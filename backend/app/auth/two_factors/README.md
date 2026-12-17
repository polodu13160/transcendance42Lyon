# Email verification and 2FA

Both features email a 6-digit code that the user sends back to the API. A code is valid for **5 minutes**. A successful 2FA check lasts **5 days**.

| Action | Method | URL | Body | Success |
|---|---|---|---|---|
| Verify email | `POST` | `/api/v1/…/verify_mail` | `{"code": 123456}` | `{"message": "email verified"}` |
| Resend verification code | `POST` | `/api/v1/…/resend_verification_mail` | none | `{"message": "email has been sent"}` |
| Check 2FA status | `GET` | `/api/v1/…/is_2FA_validated` | none | `true` or `false` |
| Verify 2FA | `POST` | `/api/v1/…/verify_2FA` | `{"code": 123456}` | `{"message": "email verified"}` |
| Resend 2FA code | `POST` | `/api/v1/…/resend_2FA_mail` | none | `{"message": "email has been sent"}` |

> **To confirm:** `…` stands for the prefix of `routerAuth` (check `http://localhost:8000/docs`, tag `auth`). All routes use `get_user_from_token`; this README assumes it reads a `token` query parameter.

## How it works

1. `send_verification_mail` or `send_2FA_mail` generates a code and an expiry date, emails the code, then saves both on the user (`code_sent`, `code_expire_at`).
2. The user submits the code.
3. The API checks that it matches and has not expired, otherwise it returns `400` (`invalid/expired verification code`).
4. On success the code is erased (single use) and `create_session` is called.

`verify_mail` sets `is_email_verified`. `verify_2FA` also sets it, and sets `_2fa_valid_untill` to now + 5 days.

Email verification and 2FA **share the same columns**: sending a new code of either type replaces the previous one.
