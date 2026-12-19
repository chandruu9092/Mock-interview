from sqlalchemy import Column, Integer, String
from database import Base


class ServiceRoute(Base):
    __tablename__ = "service_routes"

    id = Column(Integer, primary_key=True, index=True)
    service_name = Column(String(64), unique=True, nullable=False, index=True)
    base_url = Column(String(255), nullable=False)
