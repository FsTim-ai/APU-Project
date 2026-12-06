"""Demo data for the job form's "Fill demo data" buttons (form-first design §6.1): a job title plus the items.

Receipts are rendered with the same renderer as the hidden set, so their arithmetic is consistent, but
use suppliers and items that are NOT in the hidden set. Chats are public-style messages written here.
"""
from __future__ import annotations

from .seed_cases import RECEIPTS, REPLIES, render_receipt

MY_SUPPLIERS = ["Kedai Lampu Seri Gombak", "Syarikat Beras Wangi Kedah", "Pasar Borong Selayang Enterprise",
                "Kilang Kotak Shah Alam", "Kedai Runcit Bukit Beruang", "Perniagaan Plastik Klang",
                "Kedai Elektrik Ipoh Jaya", "Bekalan Pejabat Melaka", "Kopi Tenom Trading"]
CN_SUPPLIERS = ["Shenzhen Mingde Trading", "Yiwu Huaxin Packaging", "Guangzhou Lianfa Textiles", "Xiamen Haoyun Tea Co",
                "Dongguan Ruitai Electronics", "Foshan Meijia Ceramics", "Ningbo Jinsheng Hardware"]
MY_ITEMS = [("Lampu LED 9W", 12.00, "016"), ("Beras wangi 10kg", 38.00, "011"), ("Kotak kadbod 20pcs", 18.50, "027"),
            ("Pita pelekat 48mm", 4.20, "027"), ("Kipas meja 12in", 65.00, "016")]
CN_ITEMS = [("LED bulb 9W 100pcs (灯泡)", 300.00, "016"), ("Tea leaves 5kg (茶叶)", 260.00, "011"),
            ("Packing tape 48mm x 72 (胶带)", 150.00, "027"), ("Ceramic mug 48pcs (陶瓷杯)", 420.00, "031")]
CHATS = [
    "Hi boss, nak order kipas meja 2 unit. eh tak jadi 2, bagi 3 unit ya",
    "Can ship to Singapore ar? order 4 box kopi tenom",
    "老板，订5盒茶叶，送新加坡多少钱？ Singapore",
    "Salam, saya ingin membuat pesanan 30 kotak beras wangi untuk majlis. Boleh berikan sebut harga?",
    "Hello, can I order 6 packs of packing tape? Delivery to Penang please.",
    "Barang sampai rosak, nak tukar 1 unit lampu LED boleh?",
]


def _myr(i: int) -> str:
    items = [MY_ITEMS[(i + k) % len(MY_ITEMS)] for k in range(1 + i % 3)]
    return render_receipt(MY_SUPPLIERS[i % len(MY_SUPPLIERS)], f"2023{(i % 12) + 1:02d}{300000 + i * 91:06d}", f"KD-{410 + i}",
                          f"2026-11-{(i % 27) + 1:02d}", "MYR", items, [1 + (i + k) % 5 for k in range(len(items))], 6 if i % 2 else 8)[0]


def _cny(i: int) -> str:
    items = [CN_ITEMS[(i + k) % len(CN_ITEMS)] for k in range(1 + i % 2)]
    return render_receipt(CN_SUPPLIERS[i % len(CN_SUPPLIERS)], f"91440300MA{i:03d}", f"SZ-{880 + i}",
                          f"2026-10-{(i % 27) + 1:02d}", "CNY", items, [1 + (i + k) % 3 for k in range(len(items))], None)[0]


# kind -> (category, job title the demo types into "What's the job?", items for "Job details")
BATCHES = {
    "rmb": (RECEIPTS, "Ekstrak resit supplier China & Malaysia untuk MyInvois",
            lambda: [_cny(i) for i in range(7)] + [_myr(i) for i in range(3)]),
    "myr": (RECEIPTS, "Ekstrak resit supplier tempatan untuk MyInvois",
            lambda: [_myr(i) for i in range(9)] + [_cny(0)]),
    "chats": (REPLIES, "Balas chat WhatsApp pelanggan & catat pesanan", lambda: list(CHATS)),
}


def sample_batch(kind: str) -> dict | None:
    if kind not in BATCHES:
        return None
    category_slug, job_title, build = BATCHES[kind]
    return {"kind": kind, "category_slug": category_slug, "job_title": job_title, "items": build()}
