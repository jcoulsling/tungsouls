#!/bin/bash
# every person in the right order
set -e; cd "$(dirname "$0")/.."; python3 tools/mother_tex.py; python3 tools/mother_face.py 2>/dev/null || true; [ -f tools/actors_tmp/hair_dry_col.webp ] || python3 tools/hair_tex_mum.py; [ -f tools/actors_tmp/hair_wet_col.webp ] || python3 tools/hair_tex_monster.py
node tools/actors_build.mjs mother monster; python3 tools/hair_mum.py; python3 tools/hair_long.py; python3 tools/monster_warp.py
