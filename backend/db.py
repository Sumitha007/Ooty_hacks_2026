import json
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "vanaverse_observations.db"


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS observations (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                payload_json TEXT NOT NULL
            )
            """
        )
        conn.commit()


def list_observations() -> list[dict[str, Any]]:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT payload_json FROM observations ORDER BY created_at DESC"
        ).fetchall()
    return [json.loads(row["payload_json"]) for row in rows]


def upsert_observation(obs: dict[str, Any]) -> None:
    obs_id = str(obs.get("id", ""))
    created_at = str(obs.get("timestamp", ""))
    if not obs_id:
        raise ValueError("Observation missing 'id'.")
    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO observations (id, created_at, payload_json)
            VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                created_at = excluded.created_at,
                payload_json = excluded.payload_json
            """,
            (obs_id, created_at, json.dumps(obs)),
        )
        conn.commit()


def patch_observation(obs_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT payload_json FROM observations WHERE id = ?",
            (obs_id,),
        ).fetchone()
        if not row:
            return None
        obs = json.loads(row["payload_json"])
        obs.update(updates)
        conn.execute(
            "UPDATE observations SET payload_json = ? WHERE id = ?",
            (json.dumps(obs), obs_id),
        )
        conn.commit()
        return obs
