from enum import Enum


class UserRole(str, Enum):
    FARMER = "farmer"
    ADMIN = "admin"
    EXPERT = "expert"


class VerificationStatus(str, Enum):
    VERIFIED = "verified"
    PENDING = "pending"
    REJECTED = "rejected"
    CLARIFICATION_REQUIRED = "clarification_required"


class ExpressionType(str, Enum):
    STANDARD = "standard"
    REGIONAL = "regional"
    COLLOQUIAL = "colloquial"


class KnowledgeReviewStatus(str, Enum):
    DRAFT = "draft"
    UNDER_REVIEW = "under_review"
    PUBLISHED = "published"
    ARCHIVED = "archived"


class KnowledgeCategory(str, Enum):
    CROP_SELECTION = "crop_selection"
    CULTIVATION = "cultivation"
    IRRIGATION = "irrigation"
    PEST_MANAGEMENT = "pest_management"
    DISEASE_AWARENESS = "disease_awareness"
    WEATHER = "weather"
    MARKET_INFORMATION = "market_information"
    GOVERNMENT_SCHEMES = "government_schemes"


class ReferralStatus(str, Enum):
    OPEN = "open"
    IN_REVIEW = "in_review"
    ANSWERED = "answered"


class ReferralPriority(str, Enum):
    NORMAL = "normal"
    HIGH = "high"
