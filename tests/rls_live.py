"""Live access-rule test against the real Supabase project: python3 tests/rls_live.py

Run by hand after changing a table, rule or sign-in setting (not in CI: it needs the
network and creates accounts). It uses only the public key from js/config.js, makes two
throwaway accounts with example.com addresses, checks that neither can reach the other's
row and that a visitor reaches nothing, then deletes both. It never prints keys, tokens
or anyone's data.
"""
import json, re, secrets, sys, urllib.error, urllib.request
from pathlib import Path

CONFIG = (Path(__file__).resolve().parent.parent / "js" / "config.js").read_text()
URL = re.search(r'supabaseUrl:\s*"([^"]+)"', CONFIG).group(1).rstrip("/")
KEY = re.search(r'supabaseKey:\s*"([^"]+)"', CONFIG).group(1)
failures = []


def check(ok, what):
    print(("ok    " if ok else "FAIL  ") + what)
    if not ok:
        failures.append(what)


def call(path, body=None, token=None, method=None, prefer=None):
    headers = {"apikey": KEY, "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if prefer:
        headers["Prefer"] = prefer
    req = urllib.request.Request(URL + path, None if body is None else json.dumps(body).encode(),
                                 headers, method=method or ("GET" if body is None else "POST"))
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            status, text = r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        status, text = e.code, e.read().decode()
    try:
        return status, json.loads(text) if text else None
    except ValueError:
        return status, None


def code(data):
    return str((data or {}).get("error_code") or (data or {}).get("code") or "") if isinstance(data, dict) else ""


def sign_in(user):
    return call("/auth/v1/token?grant_type=password", {"email": user["email"], "password": user["password"]})


def refresh(token):
    return call("/auth/v1/token?grant_type=refresh_token", {"refresh_token": token})


def make_user():
    user = {"email": f"klaar-rls-test-{secrets.token_hex(8)}@example.com", "password": secrets.token_urlsafe(18)}
    status, data = call("/auth/v1/signup", {"email": user["email"], "password": user["password"]})
    if status != 200 or not data or not data.get("access_token"):
        sys.exit(f"could not create a test account: HTTP {status} {code(data)} (is Confirm email on?)")
    user.update(access=data["access_token"], refresh=data["refresh_token"], uid=data["user"]["id"])
    return user


def rows(token, query="select=user_id"):
    return call("/rest/v1/progress?" + query, token=token)


def anonymous():
    status, data = rows(None)
    check(status in (401, 403) or data == [], f"visitor cannot read progress (HTTP {status})")
    fake = "00000000-0000-0000-0000-000000000000"
    status, data = call("/rest/v1/progress", {"user_id": fake, "data": {}})
    check(status in (401, 403), f"visitor cannot insert (HTTP {status})")
    status, data = call("/rest/v1/progress?user_id=eq." + fake, {"data": {}}, method="PATCH", prefer="return=representation")
    check(status in (401, 403) or data == [], f"visitor cannot update (HTTP {status})")
    status, data = call("/rest/v1/progress?user_id=eq." + fake, method="DELETE", prefer="return=representation")
    check(status in (401, 403) or data == [], f"visitor cannot delete (HTTP {status})")
    status, data = call("/rest/v1/rpc/delete_me", {})
    check(status in (401, 403, 404), f"visitor cannot call delete_me (HTTP {status})")
    status, data = call("/storage/v1/bucket")
    check(status >= 400 or data == [], f"visitor sees no storage buckets (HTTP {status})")


def between(a, b):
    for u, mark in ((a, "A"), (b, "B")):
        status, _ = call("/rest/v1/progress?on_conflict=user_id", {"user_id": u["uid"], "data": {"mark": mark}},
                         u["access"], prefer="resolution=merge-duplicates,return=minimal")
        check(status in (200, 201), f"{mark} can save their own row (HTTP {status})")
    status, data = rows(a["access"])
    check(status == 200 and [r["user_id"] for r in data] == [a["uid"]], f"A reading everything gets only A's row ({len(data or [])} rows)")
    status, data = rows(a["access"], "select=data&user_id=eq." + b["uid"])
    check(data == [], "A cannot read B's row")
    status, data = call("/rest/v1/progress?user_id=eq." + b["uid"], {"data": {"mark": "hacked"}}, a["access"], "PATCH", "return=representation")
    check(status in (401, 403) or data == [], f"A cannot change B's row (HTTP {status})")
    status, data = call("/rest/v1/progress?user_id=eq." + b["uid"], token=a["access"], method="DELETE", prefer="return=representation")
    check(status in (401, 403) or data == [], f"A cannot delete B's row (HTTP {status})")
    status, data = call("/rest/v1/progress?on_conflict=user_id", {"user_id": b["uid"], "data": {"mark": "hacked"}},
                        a["access"], prefer="resolution=merge-duplicates,return=minimal")
    check(status in (401, 403), f"A cannot upsert over B's row (HTTP {status})")
    status, data = call("/rest/v1/progress?user_id=eq." + a["uid"], {"user_id": b["uid"]}, a["access"], "PATCH", "return=representation")
    check(status >= 400 or data == [], f"A cannot hand their row to B (HTTP {status})")
    status, data = rows(b["access"], "select=data")
    check(status == 200 and data and data[0]["data"] == {"mark": "B"}, "B's row is untouched")
    big = {"blob": secrets.token_hex(2_000_000)}  # random, so compression cannot shrink it under the limit
    status, data = call("/rest/v1/progress?user_id=eq." + a["uid"], {"data": big}, a["access"], "PATCH", "return=minimal")
    check(status >= 400, f"an oversized save is refused (HTTP {status})")


def sessions(a):
    status, second = sign_in(a)
    check(status == 200, "A can sign in on a second phone")
    second_refresh = (second or {}).get("refresh_token")
    new = secrets.token_urlsafe(18)
    status, data = call("/auth/v1/user", {"password": new}, a["access"], "PUT")
    check(status == 200, f"A can change the password (HTTP {status} {code(data)})")
    if status == 200:
        a["password"] = new
    status, _ = refresh(second_refresh)
    check(status >= 400, f"changing the password signs out the other phone (HTTP {status})")
    status, third = sign_in(a)
    token = (third or {}).get("access_token")
    status, _ = call("/auth/v1/logout?scope=local", {}, token)
    check(status in (200, 204), "sign out works")
    status, _ = refresh((third or {}).get("refresh_token"))
    check(status >= 400, f"a signed-out session cannot be renewed (HTTP {status})")
    status, data = call("/auth/v1/signup", {"email": f"klaar-rls-test-{secrets.token_hex(8)}@example.com", "password": "abc12"})
    check(status >= 400, f"the server refuses a 5 character password (HTTP {status})")
    if status == 200 and data and data.get("access_token"):
        call("/rest/v1/rpc/delete_me", {}, data["access_token"])


def delete(user, name):
    """Delete a test account and prove it is gone."""
    status, data = sign_in(user)
    token = (data or {}).get("access_token") or user["access"]
    status, _ = call("/rest/v1/rpc/delete_me", {}, token)
    check(status in (200, 204), f"{name} can delete their account (HTTP {status})")
    status, data = sign_in(user)
    check(status >= 400, f"{name} cannot sign in after deletion (HTTP {status})")
    status, data = rows(token)
    check(status >= 400 or data == [], f"{name}'s saved progress is gone")
    status, _ = call("/rest/v1/progress", {"user_id": user["uid"], "data": {}}, token)
    check(status >= 400, f"{name}'s old token cannot write a new row (HTTP {status})")


def main():
    users = []
    try:
        anonymous()
        users.append(make_user())
        users.append(make_user())
        a, b = users
        between(a, b)
        sessions(a)
    finally:
        for user, name in zip(users, ("A", "B")):
            delete(user, name)
    print("OK" if not failures else f"{len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
