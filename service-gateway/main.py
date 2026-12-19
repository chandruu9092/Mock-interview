import os
import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import SessionLocal, get_db
from models import ServiceRoute
from seeders.seed_routes import seed_routes

app = FastAPI(title="Mock Interview Service Gateway")

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "http://172.28.0.40,http://172.28.0.30").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

HOP_BY_HOP_HEADERS = {"host", "content-length", "connection", "transfer-encoding"}

seed_routes()


@app.get("/health")
def health():
    return {"status": "ok", "service": "service-gateway"}


@app.get("/routes")
def list_routes(db: Session = Depends(get_db)):
    routes = db.query(ServiceRoute).all()
    return [{"service": r.service_name, "baseUrl": r.base_url} for r in routes]


@app.api_route(
    "/service/{service_name}/{endpoint:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)
async def proxy(service_name: str, endpoint: str, request: Request, db: Session = Depends(get_db)):
    route = db.query(ServiceRoute).filter(ServiceRoute.service_name == service_name).first()
    if not route:
        raise HTTPException(status_code=404, detail=f"Unknown service: {service_name}")

    target_url = f"{route.base_url}/{endpoint}"
    headers = {k: v for k, v in request.headers.items() if k.lower() not in HOP_BY_HOP_HEADERS}
    body = await request.body()

    async with httpx.AsyncClient(timeout=180.0) as client:
        upstream = await client.request(
            method=request.method,
            url=target_url,
            params=request.query_params,
            headers=headers,
            content=body,
        )

    response_headers = {
        k: v for k, v in upstream.headers.items() if k.lower() not in HOP_BY_HOP_HEADERS
    }
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        headers=response_headers,
    )
