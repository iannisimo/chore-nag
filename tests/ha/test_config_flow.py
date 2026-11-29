"""Config and options flow tests."""

from __future__ import annotations

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.chore_nag.const import DEFAULT_OPTIONS, DOMAIN

EXPECTED_DEFAULTS = {
    "participants": [],
    "nag_chance": 75,
    "min_gap": 5,
    "photo_bonus": 0.2,
    "skip_penalty": 1.0,
    "snooze_penalty": 0.5,
    "snooze_minutes": 30,
    "skips_in_feed": False,
    "timer_points_per_minute": 0.5,
    "debug": False,
    "availability_options": ["available", "busy", "wfh", "sleeping", "guests"],
}


async def _entry(hass, participants=None) -> MockConfigEntry:
    options = dict(DEFAULT_OPTIONS, participants=participants or [])
    entry = MockConfigEntry(domain=DOMAIN, title="chore-nag", data={}, options=options)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _open_menu(hass, entry, step: str):
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.MENU
    assert result["menu_options"] == ["settings", "add_participant", "remove_participant"]
    return await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": step})


def _settings_input(**overrides):
    new = {k: v for k, v in EXPECTED_DEFAULTS.items() if k != "participants"}
    new.update(overrides)
    return new


async def test_user_step_creates_entry(hass, setup_ha):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    if result["type"] is FlowResultType.FORM:
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "chore-nag"
    assert dict(result["result"].options) == EXPECTED_DEFAULTS


async def test_second_entry_aborts(hass, setup_ha):
    await _entry(hass)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "single_instance_allowed"


async def test_add_participant(hass, setup_ha):
    entry = await _entry(hass)
    result = await _open_menu(hass, entry, "add_participant")
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "person": "person.ann",
            "notify_service": "notify.mobile_app_ann",
            "quiet_start": "23:00:00",
            "quiet_end": "07:00:00",
        },
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["participants"] == [
        {"person": "person.ann", "notify_service": "notify.mobile_app_ann", "quiet_start": "23:00", "quiet_end": "07:00"}
    ]


async def test_add_participant_duplicate(hass, setup_ha):
    entry = await _entry(
        hass,
        [{"person": "person.ann", "notify_service": "notify.mobile_app_ann", "quiet_start": None, "quiet_end": None}],
    )
    result = await _open_menu(hass, entry, "add_participant")
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"person": "person.ann", "notify_service": "notify.mobile_app_ann"}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"person": "duplicate"}


async def test_add_participant_without_user(hass, setup_ha):
    entry = await _entry(hass)
    result = await _open_menu(hass, entry, "add_participant")
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"person": "person.carl", "notify_service": "notify.mobile_app_ann"}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"person": "no_user"}


async def test_quiet_pair_required(hass, setup_ha):
    entry = await _entry(hass)
    result = await _open_menu(hass, entry, "add_participant")
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {"person": "person.ann", "notify_service": "notify.mobile_app_ann", "quiet_start": "23:00:00"},
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"base": "quiet_pair"}


async def test_remove_participant(hass, setup_ha):
    entry = await _entry(
        hass,
        [{"person": "person.ann", "notify_service": "notify.mobile_app_ann", "quiet_start": None, "quiet_end": None}],
    )
    result = await _open_menu(hass, entry, "remove_participant")
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"person": "person.ann"})
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["participants"] == []


async def test_settings_step(hass, setup_ha):
    entry = await _entry(hass)
    result = await _open_menu(hass, entry, "settings")
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], _settings_input(nag_chance=90, skips_in_feed=True)
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["nag_chance"] == 90
    assert entry.options["skips_in_feed"] is True
    assert entry.options["participants"] == []


async def test_availability_must_include_available(hass, setup_ha):
    entry = await _entry(hass)
    result = await _open_menu(hass, entry, "settings")
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], _settings_input(availability_options=["busy", "sleeping"])
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"availability_options": "need_available"}


async def test_settings_drop_old_nag_range(hass, setup_ha):
    """nag_min/nag_max (pre-leeway) are removed from the options on the next save."""
    entry = await _entry(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "nag_min": 20, "nag_max": 60})
    result = await _open_menu(hass, entry, "settings")
    result = await hass.config_entries.options.async_configure(result["flow_id"], _settings_input())
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert "nag_min" not in entry.options and "nag_max" not in entry.options
