"""Fixtures for the chore-nag Home Assistant integration tests."""

from __future__ import annotations

import copy
from datetime import timedelta
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from custom_components.chore_nag.const import DEFAULT_OPTIONS, DOMAIN
from custom_components.chore_nag.core import Chore, ChoreSpec, Recurring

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


@pytest.fixture
async def coordinator(hass, setup_ha, config_entry):
    """Set up the integration and return its coordinator."""
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    return config_entry.runtime_data


def recurring_spec(name: str = "Bathroom", points: int = 30, days: float = 7, rate: float | None = 0) -> ChoreSpec:
    """Untimed (just marked done) unless `rate` is given (None = the default rate)."""
    return ChoreSpec(name=name, points=points, schedule=Recurring(timedelta(days=days)), points_per_minute=rate)


async def create_recurring(coordinator, actor: str = "person.ann", **kwargs) -> Chore:
    spec = recurring_spec(**kwargs)
    return await coordinator.async_run(lambda h, now: h.create_chore(actor, spec, now))
