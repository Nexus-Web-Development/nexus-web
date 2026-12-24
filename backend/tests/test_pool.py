import psycopg
import pytest
from fastapi import HTTPException

from access import database, pool


def backend_id():
    request = database()
    connection = next(request)
    found = connection.execute("SELECT pg_backend_pid() AS id").fetchone()["id"]
    with pytest.raises(StopIteration):
        next(request)
    return found


def test_requests_share_a_connection():
    assert backend_id() == backend_id()


def test_a_closed_connection_is_replaced():
    first = backend_id()
    with psycopg.connect(pool().conninfo, autocommit=True) as other:
        other.execute("SELECT pg_terminate_backend(%s, 5000)", (first,))
    assert backend_id() != first


def test_a_failed_request_saves_nothing():
    request = database()
    connection = next(request)
    connection.execute("UPDATE pages SET title = 'Unsaved' WHERE slug = 'about'")
    with pytest.raises(HTTPException):
        request.throw(HTTPException(422))
    request = database()
    row = (
        next(request).execute("SELECT title FROM pages WHERE slug = 'about'").fetchone()
    )
    request.close()
    assert row["title"] != "Unsaved"
