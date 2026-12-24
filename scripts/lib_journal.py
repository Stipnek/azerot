"""Shared browser-test helper for the quest journal (rule 11: one copy).

On a phone the journal is a sheet over the map (owner 2026-12-11, variant A): collapsed it shows only the selected quest,
«Журнал заданий» (#jhandle) opens the whole list. A test that picks a quest opens the sheet first, as a player would.
"""


def pick_quest(pg, qid):
    """Click the quest `qid` (map marker or journal row), opening the phone journal sheet if the quest is hidden in it."""
    row = pg.locator('[data-q="%s"]' % qid).first
    if not row.is_visible() and pg.locator('#jhandle').is_visible():
        pg.locator('#jhandle').click()
    listed = pg.locator('#journal.open [data-q="%s"]' % qid).first  # the open phone journal covers the foot of the map (Coldridge Valley): its row, not the marker under it
    (listed if pg.locator('#jhandle').is_visible() and listed.is_visible() else row).click()
