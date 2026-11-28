"""Fixtures for the chore-nag Home Assistant integration tests."""

from __future__ import annotations

import copy
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from custom_components.chore_nag.const import DEFAULT_OPTIONS, DOMAIN

FROZEN_NOW = "2026-11-10T18:00:00Z"  # Tuesday, 19:00 Europe/Rome


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Enable loading custom_components in every test."""
    return


@pytest.fixture(autouse=True)
def frozen_time(freezer):
    freezer.move_to(FROZEN_NOW)
    return freezer


@pytest.fixture
async def setup_ha(hass, hass_admin_user):
    """Time zone, persons and mock notify services. Ann is the admin test user."""
    await hass.config.async_set_time_zone("Europe/Rome")
    hass.states.async_set(
        "person.ann", "home", {"friendly_name": "Ann", "user_id": hass_admin_user.id}
    )
    hass.states.async_set("person.bob", "not_home", {"friendly_name": "Bob", "user_id": "ub"})
    hass.states.async_set("person.carl", "home", {"friendly_name": "Carl"})
    calls = {
        "ann": async_mock_service(hass, "notify", "mobile_app_ann"),
        "bob": async_mock_service(hass, "notify", "mobile_app_bob"),
    }
    return calls


@pytest.fixture
def notify_calls(setup_ha):
    return setup_ha


def participant_options() -> list[dict[str, Any]]:
    return [
        {"person": "person.ann", "notify_service": "notify.mobile_app_ann", "quiet_start": None, "quiet_end": None},
        {"person": "person.bob", "notify_service": "notify.mobile_app_bob", "quiet_start": None, "quiet_end": None},
    ]


def make_options(**overrides: Any) -> dict[str, Any]:
    options = copy.deepcopy(DEFAULT_OPTIONS)
    options["participants"] = participant_options()
    options.update(overrides)
    return options


@pytest.fixture
def config_entry(hass) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="chore-nag", data={}, options=make_options())
    entry.add_to_hass(hass)
    return entry
