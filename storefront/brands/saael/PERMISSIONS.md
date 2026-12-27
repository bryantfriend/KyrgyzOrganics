# SaaEl access

Studio checks Firebase Auth custom claims on access, publishing and artwork uploads. A profile field alone cannot authorize Studio writes. After a claim change, sign out and back in.

| Signed role | Website editor | Appointment records |
|---|---|---|
| Platform super admin | Yes | Yes |
| SaaEl admin, owner or manager | Yes | Yes |
| SaaEl marketing | Yes | No |
| Studio-only editor with the saaelStudio claim | Content and new website images | No |
| Unrelated store admin or visitor | No | No |

Public requests and occupied times use the saaelBookings callable. Appointment records, rate limits and occupancy documents must remain private. Only authorized staff can list requests and change their status. Keep contact details out of public site content and backups. The optional public WhatsApp number is visible to visitors.

Firebase rules are maintained separately. Verify the deployed rules before changing access. Use the demo-project emulator tests for checks without production writes.
