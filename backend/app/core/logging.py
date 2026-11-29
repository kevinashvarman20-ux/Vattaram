import logging


def configure_logging(level: str = "INFO") -> None:
    """Configure baseline application logging without exposing sensitive payloads."""
    resolved_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=resolved_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
