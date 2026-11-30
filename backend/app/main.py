import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database.database import engine, Base, SessionLocal
from app.models.db_models import User
from app.utils.security import hash_password
from app.api.endpoints import (
    auth, dataset, transactions, predict, graph, model, dashboard, reports
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("graphshield")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create SQLite tables
    logger.info("Initializing GraphShield database tables...")
    Base.metadata.create_all(bind=engine)

    # Seed default admin user if not exists
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin = User(
                username="admin",
                email="admin@graphshield.ai",
                full_name="Lead Fraud Analyst",
                hashed_password=hash_password("admin123"),
                role="admin",
                is_active=True
            )
            db.add(admin)
            db.commit()
            logger.info("Created default administrator account (admin / admin123).")
    finally:
        db.close()

    yield
    logger.info("Shutting down GraphShield application.")


app = FastAPI(
    title="GraphShield API",
    description="Intelligent Fraud Detection Using Graph-Augmented Features on IEEE-CIS Dataset",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for Vite frontend (http://localhost:5173, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(auth.router, prefix="/api")
app.include_router(dataset.router, prefix="/api")
app.include_router(transactions.router, prefix="/api")
app.include_router(predict.router, prefix="/api")
app.include_router(graph.router, prefix="/api")
app.include_router(model.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(reports.router, prefix="/api")


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "GraphShield Fraud Detection Engine",
        "version": "1.0.0"
    }


# Mount compiled frontend dist if available
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
    logger.info(f"Mounted frontend static build from: {frontend_dist}")

