import os
from database import SessionLocal
from models import ServiceRoute

DEFAULT_ROUTES = {
    "backend": os.getenv("BACKEND_SERVICE_URL", "http://172.28.0.20:8080"),
    "ai": os.getenv("AI_SERVICE_URL", "http://172.28.0.60:8000"),
}


def seed_routes():
    with SessionLocal() as db:
        for name, url in DEFAULT_ROUTES.items():
            exists = db.query(ServiceRoute).filter(ServiceRoute.service_name == name).first()
            if not exists:
                db.add(ServiceRoute(service_name=name, base_url=url.rstrip("/")))
        db.commit()
