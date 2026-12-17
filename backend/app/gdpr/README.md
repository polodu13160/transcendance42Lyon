# GDPR: data export and account deletion

Two endpoints let a logged-in user receive a copy of their data by email, or delete their account.

| Action | Method | URL | Success |
|---|---|---|---|
| Export data | `POST` | `/api/v1/gdpr/export?token=…` | `200`, body `null` |
| Delete account | `DELETE` | `/api/v1/gdpr/delete?token=…` | `200`, body `null` |

Interactive docs: `http://localhost:8000/docs`, tag `gdpr`.

> **To confirm:** both routes authenticate through `get_user_from_token` (`app/auth/sessions.py`). This README assumes it reads a `token` query parameter. `/delete` does declare `token: str` in the query. If the dependency reads a header or a cookie instead, update the examples below.

## How it works

### Export

1. `get_user_from_token` identifies the user.
2. If the email is verified, `mail_export` builds a PDF (`gen_pdf.py`).
3. The data is emailed to the user, in the message body and as a PDF attachment.
4. The temporary PDF is removed from the server.

Exported fields: first name, last name, nickname, account creation date, email, wallet address.

**If the email is not verified, nothing is sent but the API still returns `200`.** The frontend must check the verification status itself before showing a success message.

### Delete

1. `get_user_from_token` identifies the user.
2. The session is deleted (`delete_session`).
3. A confirmation email with a PDF summary is sent (`mail_deletion`).
4. The account is deleted (`delete_user`).

Deletion is **irreversible**. No email verification is required.

If sending the email fails, the account is not deleted. The session may already be gone, so the user has to log in again and retry.

## Frontend integration

```js
const API_URL = "http://localhost:8000/api/v1";

async function gdprRequest(path, method, token) {
  const params = new URLSearchParams({ token });
  const res = await fetch(`${API_URL}/gdpr/${path}?${params}`, {
    method,
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`GDPR ${path} failed: ${res.status}`);
  }
}

export const exportData = (token) => gdprRequest("export", "POST", token);
export const deleteAccount = (token) => gdprRequest("delete", "DELETE", token);
```

Delete button example:

```js
async function onDeleteClick(token) {
  if (!window.confirm("Delete your account? This cannot be undone.")) return;

  try {
    await deleteAccount(token);
    // Clear the stored token and user state here
    window.location.href = "/";
  } catch (err) {
    alert("Deletion failed. Please log in again and retry.");
  }
}
```

UI tips:

- Disable the button while the request is running: PDF generation and email sending take a moment.
- After an export, tell the user to check their inbox.

### CORS

Allowed origins are listed in `main.py` (`origins`), including `http://localhost:5173` and `https://localhost:5173`. Add your origin there if the frontend runs elsewhere.

## Files

| File | Role |
|---|---|
| GDPR routes module | The two endpoints (`routerGDPR`) |
| `app/gdpr/mail_export.py` | Export email |
| `app/gdpr/mail_deletion.py` | Deletion email |
| `app/gdpr/gen_pdf.py` | PDF generation (ReportLab) |

Email settings come from `mail_conf` in `app/set_mail/set_mail.py`.

## Known limitations

- A token in the URL can end up in server logs and browser history. An `Authorization` header would be safer.
- PDF file names use only the first and last name, so two simultaneous requests from namesakes could collide.
- User values are inserted into the email HTML without escaping.
- The deletion email says the data is deleted before `delete_user` has run.