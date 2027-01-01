#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "psycopg2-binary>=2.9",
# ]
# ///
import json
import os
import sys
from pathlib import Path

import psycopg2
from psycopg2 import sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from psycopg2.extras import execute_values

BASE_DIR = Path(__file__).resolve().parent
JSON_PATH = BASE_DIR / "fm-17.json"
DB_NAME = "cardgame"

COLUMNS = (
    "id",
    "player_id",
    "fm_version",
    "name",
    "nationality",
    "positions",
    "height",
    "team",
    "season",
    "age",
    "appearances",
    "goals",
    "goals_conceded",
    "assists",
    "clean_sheets",
    "avg_rating",
    "avg_fanta_rating",
    "mental",
    "physical",
    "technical",
    "shooting",
    "defence",
    "goalkeeper",
    "overall",
    "rarity",
)

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY,
    player_id INTEGER NOT NULL,
    fm_version INTEGER NOT NULL,
    name TEXT NOT NULL,
    nationality TEXT NOT NULL,
    positions TEXT[] NOT NULL,
    height INTEGER NOT NULL,
    team TEXT NOT NULL,
    season TEXT NOT NULL,
    age INTEGER NOT NULL,
    appearances INTEGER NOT NULL,
    goals INTEGER NOT NULL,
    goals_conceded INTEGER NOT NULL,
    assists INTEGER NOT NULL,
    clean_sheets INTEGER NOT NULL,
    avg_rating DOUBLE PRECISION NOT NULL DEFAULT 0,
    avg_fanta_rating DOUBLE PRECISION NOT NULL DEFAULT 0,
    mental INTEGER NOT NULL,
    physical INTEGER NOT NULL,
    technical INTEGER NOT NULL,
    shooting INTEGER NOT NULL,
    defence INTEGER NOT NULL,
    goalkeeper INTEGER NOT NULL,
    overall INTEGER NOT NULL,
    rarity TEXT NOT NULL,
    UNIQUE (player_id, season, rarity)
);
"""


def connection_params(dbname):
    params = {
        "dbname": dbname,
        "host": os.getenv("PGHOST", "localhost"),
        "port": os.getenv("PGPORT", "5432"),
        "user": os.getenv("PGUSER") or os.getenv("USER") or "postgres",
    }
    if os.getenv("PGPASSWORD"):
        params["password"] = os.environ["PGPASSWORD"]
    return params


def int_or_zero(mapping, key):
    value = mapping.get(key)
    return 0 if value is None else int(value)


def float_or_zero(mapping, key):
    value = mapping.get(key)
    return 0.0 if value is None else float(value)


def load_cards(json_paths):
    cards = []
    for json_path in json_paths:
        with open(json_path, encoding="utf-8") as file:
            cards.extend(json.load(file))
    return cards


def apply_bonus_effect(card, bonus):
    season = bonus.get("season", card["season"])
    age = bonus.get("age", card["age"])
    bonus_type = bonus["type"]
    stats = dict(card.get("seasonStats", {}))
    ratings = dict(card.get("ratings", {}))

    def add_rating(key, amount):
        if key in ratings:
            ratings[key] += amount

    def add_all_ratings(amount):
        for key in ratings:
            ratings[key] += amount

    if bonus_type == "rookie":
        add_rating("physical", 10)
        for key in ratings:
            if key not in ("mental", "physical", "overall"):
                ratings[key] += 5
        add_rating("overall", 2)
    elif bonus_type == "memeMaster":
        age -= 10
    elif bonus_type == "hattrickHero":
        add_rating("shooting", 20)
        add_rating("overall", 2)
    elif bonus_type == "luckyLoanee":
        stats["avgRating"] = round(float_or_zero(stats, "avgRating") + 0.5, 2)
        stats["avgFantaRating"] = round(
            float_or_zero(stats, "avgFantaRating") + 0.5, 2
        )
        add_all_ratings(2)
    elif bonus_type == "everlastingVeteran":
        add_rating("physical", 10)
        add_rating("mental", 15)
        add_rating("overall", 3)
    elif bonus_type == "intenseEnforcer":
        add_rating("physical", 15)
        add_rating("mental", 5)
        add_rating("defence", 5)
        add_rating("overall", 3)
    elif bonus_type == "benchBeast":
        add_all_ratings(5)
    elif bonus_type == "clubCaptain":
        add_rating("mental", 20)
        for key in ratings:
            if key != "mental":
                ratings[key] += 5
    elif bonus_type == "awardWinner":
        stats["avgRating"] = round(float_or_zero(stats, "avgRating") + 1, 2)
        stats["avgFantaRating"] = round(
            float_or_zero(stats, "avgFantaRating") + 1, 2
        )
        add_all_ratings(4)
    elif bonus_type == "nightmareFuel":
        add_all_ratings(3)
    else:
        raise ValueError(
            f"Unknown bonus card type '{bonus_type}' for player '{card['name']}'"
        )

    return season, age, bonus_type, stats, ratings


def short_season(season):
    return season.rsplit("/", 1)[-1]


def make_card_id(player_id, season, rarity):
    return f"{player_id}-{short_season(season)}-{rarity}"


def get_fm_version(card):
    fm_version = card.get("fm-version", card.get("fmVersion"))
    if fm_version is None:
        raise ValueError(f"Missing fm-version for player '{card['name']}'")
    return int(fm_version)


def get_nationality(card):
    nationality = card.get("Nationality", card.get("nationality"))
    if not nationality:
        raise ValueError(f"Missing nationality for player '{card['name']}'")
    return str(nationality)


def make_row(card, player_id, season, age, rarity, stats, ratings):
    season = short_season(season)
    return (
        make_card_id(player_id, season, rarity),
        player_id,
        get_fm_version(card),
        card["name"],
        get_nationality(card),
        card["positions"],
        card["height"],
        card["team"],
        season,
        age,
        int_or_zero(stats, "appearances"),
        int_or_zero(stats, "goals"),
        int_or_zero(stats, "goalsConceded"),
        int_or_zero(stats, "assists"),
        int_or_zero(stats, "cleanSheets"),
        float_or_zero(stats, "avgRating"),
        float_or_zero(stats, "avgFantaRating"),
        int_or_zero(ratings, "mental"),
        int_or_zero(ratings, "physical"),
        int_or_zero(ratings, "technical"),
        int_or_zero(ratings, "shooting"),
        int_or_zero(ratings, "defence"),
        int_or_zero(ratings, "goalkeeper"),
        int_or_zero(ratings, "overall"),
        rarity,
    )


def build_rows(cards, existing_player_ids):
    player_ids = dict(existing_player_ids)
    next_id = max(player_ids.values(), default=0) + 1
    new_players = 0
    rows = []

    for card in cards:
        name = card["name"]
        if name not in player_ids:
            player_ids[name] = next_id
            next_id += 1
            new_players += 1

        stats = card.get("seasonStats", {})
        ratings = card.get("ratings", {})

        rows.append(
            make_row(
                card,
                player_ids[name],
                card["season"],
                card["age"],
                card["rarity"],
                stats,
                ratings,
            )
        )

        for bonus in card.get("bonusCards", []):
            season, age, bonus_type, bonus_stats, bonus_ratings = (
                apply_bonus_effect(card, bonus)
            )
            rows.append(
                make_row(
                    card,
                    player_ids[name],
                    season,
                    age,
                    bonus_type,
                    bonus_stats,
                    bonus_ratings,
                )
            )

    return rows, new_players, len(player_ids)


def ensure_database():
    conn = psycopg2.connect(**connection_params("postgres"))
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)

    try:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_NAME,))
            if cur.fetchone() is None:
                cur.execute(
                    sql.SQL("CREATE DATABASE {}").format(sql.Identifier(DB_NAME))
                )
    finally:
        conn.close()


def import_cards(cards):
    conn = psycopg2.connect(**connection_params(DB_NAME))

    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(CREATE_TABLE_SQL)
                cur.execute("LOCK TABLE cards IN SHARE ROW EXCLUSIVE MODE")

                cur.execute("SELECT name, MIN(player_id) FROM cards GROUP BY name")
                existing_player_ids = dict(cur.fetchall())
                rows, new_players, total_players = build_rows(
                    cards, existing_player_ids
                )

                columns = ", ".join(f'"{column}"' for column in COLUMNS)
                update_columns = ", ".join(
                    f'"{column}" = EXCLUDED."{column}"'
                    for column in COLUMNS
                    if column not in ("id", "player_id", "fm_version", "season", "rarity")
                )

                insert_sql = f"""
                    INSERT INTO cards ({columns})
                    VALUES %s
                    ON CONFLICT (player_id, season, rarity) DO UPDATE SET
                        {update_columns}
                """
                execute_values(cur, insert_sql, rows)

                return len(rows), new_players, total_players
    finally:
        conn.close()


def main():
    json_paths = [Path(arg) for arg in sys.argv[1:]] or [JSON_PATH]
    cards = load_cards(json_paths)
    ensure_database()
    row_count, new_players, total_players = import_cards(cards)
    print(
        f"Imported {row_count} cards into '{DB_NAME}.cards' "
        f"({new_players} new players, {total_players} total unique players)."
    )


if __name__ == "__main__":
    main()
