"""Constants for the chore-nag integration."""

from __future__ import annotations

from typing import Any, Final

DOMAIN: Final = "chore_nag"
STORAGE_KEY: Final = "chore_nag.state"
STORAGE_VERSION: Final = 1
PANEL_URL: Final = "chore-nag"
STATIC_URL: Final = "/chore_nag_static"
SIGNAL_CHANGED: Final = "chore_nag_changed"

# Photos: "<YYYY-MM>/<uuid hex>.<ext>"
PHOTO_MONTH_RE: Final = r"^\d{4}-\d{2}$"
PHOTO_NAME_RE: Final = r"^[0-9a-f]{32}\.(jpg|png|webp|heic)$"
PHOTO_ID_RE: Final = r"^\d{4}-\d{2}/[0-9a-f]{32}\.(jpg|png|webp|heic)$"

CONF_PARTICIPANTS: Final = "participants"
CONF_PERSON: Final = "person"
CONF_NOTIFY_SERVICE: Final = "notify_service"
CONF_QUIET_START: Final = "quiet_start"
CONF_QUIET_END: Final = "quiet_end"
CONF_NAG_CHANCE: Final = "nag_chance"  # percent: chance of at least one nag within a chore's leeway
CONF_MIN_GAP: Final = "min_gap"
CONF_PHOTO_BONUS: Final = "photo_bonus"
CONF_SKIP_PENALTY: Final = "skip_penalty"
CONF_SNOOZE_PENALTY: Final = "snooze_penalty"
CONF_SNOOZE_MINUTES: Final = "snooze_minutes"
CONF_SKIPS_IN_FEED: Final = "skips_in_feed"
CONF_TIMER_POINTS: Final = "timer_points_per_minute"
CONF_AVAILABILITY_OPTIONS: Final = "availability_options"
CONF_DEBUG: Final = "debug"  # temporary debug mode

AVAILABLE: Final = "available"
DEFAULT_AVAILABILITY_OPTIONS: Final = [AVAILABLE, "busy", "wfh", "sleeping", "guests"]

# Mirrors core Settings defaults (durations in minutes).
DEFAULT_OPTIONS: Final[dict[str, Any]] = {
    CONF_PARTICIPANTS: [],
    CONF_NAG_CHANCE: 75,
    CONF_MIN_GAP: 5,
    CONF_PHOTO_BONUS: 0.2,
    CONF_SKIP_PENALTY: 1.0,
    CONF_SNOOZE_PENALTY: 0.5,
    CONF_SNOOZE_MINUTES: 30,
    CONF_SKIPS_IN_FEED: False,
    CONF_TIMER_POINTS: 0.5,
    CONF_AVAILABILITY_OPTIONS: list(DEFAULT_AVAILABILITY_OPTIONS),
    CONF_DEBUG: False,
}

SETTINGS_KEYS: Final = tuple(k for k in DEFAULT_OPTIONS if k != CONF_PARTICIPANTS)
