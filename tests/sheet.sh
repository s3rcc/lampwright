#!/bin/sh
# sh .claude/sheet.sh name cols a,b,c
FILES=$3 COLS=$2 NAME=$1 exec node tests/cdp.mjs tests/sheet.mjs --url http://localhost:5199/artifacts/sheet.html --size ${4:-1920x1080}
