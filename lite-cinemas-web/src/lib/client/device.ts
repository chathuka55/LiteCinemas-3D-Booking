'use client';
// Anonymous device id so the mock backend can list "my bookings" without accounts.
// Replace with Supabase Auth user id later (docs/04-backend-plan.md).
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem('lc_device');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('lc_device', id); }
    return id;
  } catch { return 'anon-device-0000'; }
}
