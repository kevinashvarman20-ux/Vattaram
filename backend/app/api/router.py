from fastapi import APIRouter

from app.api.routes.assistant import router as assistant_router
from app.api.routes.auth import router as auth_router
from app.api.routes.contributions import router as contributions_router
from app.api.routes.conversations import router as conversations_router
from app.api.routes.districts import router as districts_router
from app.api.routes.health import router as health_router
from app.api.routes.knowledge import router as knowledge_router
from app.api.routes.products import router as products_router
from app.api.routes.profiles import router as profiles_router
from app.api.routes.referrals import router as referrals_router
from app.api.routes.verification import router as verification_router
from app.api.routes.vocabulary import router as vocabulary_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(profiles_router)
api_router.include_router(districts_router)
api_router.include_router(products_router)
api_router.include_router(vocabulary_router)
api_router.include_router(contributions_router)
api_router.include_router(verification_router)
api_router.include_router(knowledge_router)
api_router.include_router(referrals_router)
api_router.include_router(assistant_router)
api_router.include_router(conversations_router)
