from http.server import BaseHTTPRequestHandler
import json

LEVELS = [
    {"level": n, "enemies": 5 + n * 2, "enemy_speed": round(1 + min(n * 0.025, 0.8), 2)}
    for n in range(1, 51)
]

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({
            "name": "Island Survivor 3D",
            "version": "1.0.0",
            "levels": LEVELS,
            "weapons": ["orb", "boomerang", "staff"],
            "note": "Game progress and high score are stored locally in the player's browser."
        }).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
