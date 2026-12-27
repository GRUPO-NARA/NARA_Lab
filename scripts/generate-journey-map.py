#!/usr/bin/env python3
"""Gera a arte do mapa do Nivelamento: quatro paradas (computador e celular) e as miniaturas das oito salas.

Uso: python3 scripts/generate-journey-map.py   (requer Pillow e a fonte DejaVu; rode antes generate-logic-scenes.py)
Paradas fora de OPEN saem apagadas: ao publicar um submódulo, inclua o id em OPEN e gere de novo.
Salas com aula publicada usam a própria cena; as demais são desenhadas aqui até a aula existir.
"""
import importlib.util
import json
import math
import pathlib
import random
import sys
from PIL import Image, ImageDraw, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'frontend/public/scenarios/journey'
LOGIC = ROOT / 'frontend/public/scenarios/logic'
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('case_map', ROOT / 'scripts/generate-case-map.py')
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
P, INK, AMB, WOOD, WHITE = g.P, g.INK, g.AMB, g.WOOD, g.WHITE
GREEN, RED = '#4f9a3a', '#c23b22'
OPEN = {'logic'}
HALF, NODE = 3.7, 2.55  # meia ilha e distância do centro até o ponto onde o personagem para


# --- Peças comuns
def front(m, im, x, y, w, z, h):
    m.quad(im, (P(x, y, z + h), P(x + w, y, z + h), P(x, y, z)))


def side(m, im, x, y, w, z, h):
    m.quad(im, (P(x, y + w, z + h), P(x, y, z + h), P(x, y + w, z)))


def plate(m, text, x, y, w, z, h, bg=INK, fg=AMB, size=14):
    front(m, g.sign(text, int(w * 70), int(h * 70), bg, fg, size), x, y, w, z, h)


def board(lines, w=760, h=330, bg='#fffdf8', fg=INK, size=54, title=None):
    im = Image.new('RGBA', (w, h), INK)
    d = ImageDraw.Draw(im)
    d.rectangle((10, 10, w - 11, h - 11), fill=bg)
    top = 10
    if title:
        d.rectangle((10, 10, w - 11, 74), fill=AMB)
        d.text((w / 2, 43), title, font=g.F(36), fill=INK, anchor='mm')
        top = 74
    for k, text in enumerate(lines):
        s = size
        while d.textlength(text, font=g.F(s)) > w - 48:
            s -= 2
        d.text((w / 2, top + (h - 10 - top) / len(lines) * (k + .5)), text, font=g.F(s), fill=fg, anchor='mm')
    return im


def tag(m, x, y, z, w, h, text, bg, fg, size):
    """Placa de frente para quem olha, sem perspectiva."""
    a, b = P(x, y, z)
    m.d.rectangle((a - w, b - h, a + w, b + 4), fill=bg, outline=INK, width=3)
    m.d.text((a, b - h / 2 + 2), text, font=g.F(size), fill=fg, anchor='mm')


# --- Paradas
def island(m, cx, cy, seed):
    a, b, c, d = (P(cx + x * HALF, cy + y * HALF) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)))
    m.poly([d, c, (c[0], c[1] + 26), (d[0], d[1] + 26)], '#c9a878')
    m.poly([b, c, (c[0], c[1] + 26), (b[0], b[1] + 26)], '#ad8c60')
    m.poly([a, b, c, d], '#dfe6bd', INK, 3)
    r = random.Random(seed)
    for _ in range(150):
        x, y = P(cx + r.uniform(.2 - HALF, HALF - .2), cy + r.uniform(.2 - HALF, HALF - .2))
        m.d.rectangle((x, y, x + r.choice((4, 8)), y + 3), fill=r.choice(['#cfd9a6', '#e9eecd', '#c6d29a']))


def path(m, start, end, edge):
    (x0, y0), (x1, y1) = start, end
    x0, x1, y0, y1, t = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1), .62 if edge else .6
    a, b, c, d = P(x0 - t, y0 - t), P(x1 + t, y0 - t), P(x1 + t, y1 + t), P(x0 - t, y1 + t)
    if edge:
        m.poly([d, c, (c[0], c[1] + 14), (d[0], d[1] + 14)], '#b8996a')
        m.poly([b, c, (c[0], c[1] + 14), (b[0], b[1] + 14)], '#9c7d52')
    m.poly([a, b, c, d], '#f3e6cf', INK, 2)


def dots(m, start, end, reached):
    a, b = P(*start), P(*end)
    n = int(math.dist(a, b) // 26)
    for k in range(1, n):
        x, y = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
        m.d.ellipse((x - 7, y - 4, x + 7, y + 4), fill=AMB if reached else '#cdb891', outline=INK if reached else None, width=1)


def door(color='#ffd98a'):
    im = Image.new('RGBA', (100, 170), INK)
    d = ImageDraw.Draw(im)
    for x in (7, 53):
        d.rectangle((x, 8, x + 40, 170), fill=color)
    d.rectangle((41, 84, 45, 106), fill=INK)
    d.rectangle((55, 84, 59, 106), fill=INK)
    return im


def body(m, x, y, a, b, h, color, roof='#3b322a', z=0):
    m.box(x, y, z, a, b, h, color)
    m.box(x - .14, y - .14, z + h, a + .28, b + .28, .2, roof)


def logic(m, x, y):
    body(m, x, y, 4, 3.6, 2.5, '#f4e6c8')
    front(m, door(), x + 1.5, y + 3.6, 1, 0, 1.6)
    for k in (.25, 2.75):
        front(m, g.window(), x + k, y + 3.6, 1, .6, 1)
    front(m, g.sign('LÓGICA', 200, 34, AMB, INK, 22), x + .7, y + 3.6, 2.6, 1.85, .5)
    side(m, board(['print("Oi")'], 420, 190, '#17324a', '#ffd36b', 60), x + 4, y + .6, 2.5, .8, 1.15)
    m.box(x + 1.1, y + 1, 2.7, 1.8, 1.6, .9, AMB, top='#ffc64a')
    front(m, board(['>_'], 240, 120, INK, '#ffd36b', 80), x + 1.3, y + 2.6, 1.4, 2.8, .65)


def github(m, x, y):
    body(m, x, y, 4, 3.6, 2.9, '#8d7bb5', '#33294a')
    front(m, door('#e9ddff'), x + .4, y + 3.6, 1, 0, 1.6)
    front(m, g.sign('GITHUB', 200, 34, INK, 'white', 22), x + .4, y + 3.6, 3.1, 2.2, .5)
    front(m, g.window(), x + 1.9, y + 3.6, 1.4, .6, 1.2)
    im = Image.new('RGBA', (420, 230), INK)
    d = ImageDraw.Draw(im)
    main, branch = [(60, 150), (150, 150), (240, 150), (350, 150)], [(195, 70), (285, 70)]
    d.line([main[0], main[-1]], fill=AMB, width=9)
    d.line([main[1], *branch, main[3]], fill='#6bb44b', width=9)
    for k, (a, b) in enumerate(main + branch):
        d.ellipse((a - 17, b - 17, a + 17, b + 17), fill='#ffd36b' if k < 4 else '#9fdc82', outline='white', width=4)
    side(m, im, x + 4, y + .4, 2.8, .75, 1.5)
    m.box(x + .5, y + .6, 3.1, 1.3, 2.2, .8, '#a996cf')
    m.box(x + 2.3, y + .9, 3.1, 1, 1.4, .45, '#d9822b')


def fastapi(m, x, y):
    body(m, x, y, 4, 3.6, 2.3, '#4f9d92', '#1f4a44')
    front(m, door('#c9f3ea'), x + 2.6, y + 3.6, 1, 0, 1.6)
    front(m, g.sign('FASTAPI', 200, 34, INK, '#9ff0de', 22), x + .3, y + 3.6, 3.2, 1.72, .48)
    front(m, board(['GET'], 220, 110, '#17324a', '#ffd36b', 62), x + .35, y + 3.6, 1.9, .6, .85)
    for k, text in enumerate(('/alunos', '/notas')):
        side(m, board([text], 320, 150, size=62), x + 4, y + .35 + k * 1.65, 1.45, .75, .8)
    for k in (.5, 1.6):
        m.box(x + k, y + .7, 2.5, .8, 1.3, 1.15, '#3c4650')
        for j, color in enumerate(('#6be08a', '#ffd36b', '#6be08a')):
            m.d.line([P(x + k + .12, y + 2, 2.8 + j * .28), P(x + k + .6, y + 2, 2.8 + j * .28)], fill=color, width=4)
    a, b = P(x + 3.3, y + 1.4, 2.5), P(x + 3.3, y + 1.4, 4.6)
    m.d.line([a, b], fill=INK, width=6)
    for r in (12, 24):
        m.d.arc((b[0] - r, b[1] - r, b[0] + r, b[1] + r), 200, 340, fill='#1f8a7a', width=4)
    m.d.ellipse((b[0] - 6, b[1] - 6, b[0] + 6, b[1] + 6), fill=RED, outline=INK, width=2)


def data(m, x, y):
    body(m, x, y, 4, 3.6, 2.2, '#dd8a5a', '#5a2c17')
    front(m, door(), x + 1.5, y + 3.6, 1, 0, 1.55)
    front(m, g.sign('DADOS', 200, 34, INK, AMB, 22), x + .7, y + 3.6, 2.6, 1.66, .46)
    for k in (.25, 2.75):
        front(m, g.window(), x + k, y + 3.6, 1, .55, .95)
    im = board([], 420, 220)
    d = ImageDraw.Draw(im)
    for k, (h, color) in enumerate(((60, '#2f7fd0'), (105, GREEN), (80, AMB), (145, RED))):
        d.rectangle((50 + k * 85, 190 - h, 105 + k * 85, 190), fill=color, outline=INK, width=4)
    side(m, im, x + 4, y + .5, 2.6, .6, 1.3)
    body(m, x + .7, y + .6, 2.5, 2.2, 1.5, '#f0b183', '#5a2c17', 2.4)
    front(m, g.sign('217 MUNICÍPIOS', 220, 40, '#fffdf8', INK, 20), x + .85, y + 2.8, 2.2, 2.95, .6)
    a, b = P(x + 1.9, y + 1.7, 4.1), P(x + 1.9, y + 1.7, 5.7)
    m.d.line([a, b], fill=INK, width=5)
    m.poly([b, (b[0] + 58, b[1] + 14), (b[0], b[1] + 30)], RED)


STOPS = (('logic', logic, 4.1, '#8fb765'), ('github', github, 4.9, '#f0b441'), ('fastapi', fastapi, 5.2, '#e59a35'), ('data', data, 6.1, '#8fb765'))


def journey(name, centers, size, origin):
    g.W, g.H = size
    g.OX, g.OY = origin
    m = g.M()
    nodes = [(x + NODE, y + NODE) for x, y in centers]
    depth = sorted(range(4), key=lambda k: sum(centers[k]))
    for k in depth:
        island(m, *centers[k], k)
    legs = [((centers[0][0] - HALF + .6, nodes[0][1]), nodes[0]), *zip(nodes, nodes[1:])]
    for leg in legs[1:]:
        path(m, *leg, True)
    for leg in legs:
        path(m, *leg, False)
    for k, leg in enumerate(legs):
        dots(m, *leg, STOPS[k][0] in OPEN)
    for k, node in enumerate(nodes):
        x, y = P(*node)
        m.d.ellipse((x - 40, y - 20, x + 40, y + 20), fill=AMB if STOPS[k][0] in OPEN else '#e4d5b8', outline=INK, width=3)
    for k in depth:
        (x, y), (stop, draw, _, leaves), t = centers[k], STOPS[k], g.M()
        draw(t, x - 3, y - 2.75)
        t.tree(x - 3.1, y + 1.7, leaves, 28)
        t.plant(x + 3.1, y - 2.6, .7)
        if stop not in OPEN:
            alpha = t.im.getchannel('A')
            faded = ImageEnhance.Color(t.im.convert('RGB')).enhance(.42)
            t.im = Image.blend(faded, Image.new('RGB', faded.size, '#f3ead9'), .34).convert('RGBA')
            t.im.putalpha(alpha)
        m.im.alpha_composite(t.im)
        m.d = ImageDraw.Draw(m.im)
    m.im.save(OUT / f'mapa-{name}.webp', quality=88, method=6)
    pct = lambda p: dict(x=round(p[0] / size[0] * 100, 2), y=round(p[1] / size[1] * 100, 2))
    return dict(src=f'/scenarios/journey/mapa-{name}.webp', width=size[0], height=size[1],
                stops=[dict(id=stop[0], node=pct(P(*nodes[k])), label=pct(P(centers[k][0] - 1, centers[k][1] - 1, stop[2]))) for k, stop in enumerate(STOPS)])


# --- Salas das próximas aulas
def room(name, x=1.75, w=2.4):
    m = g.M()
    g.shell(m, 0, 0)
    m.wallx(g.sign(name, 150, 24, AMB, INK, 17), x, 2.6, w, .37)
    return m


def windows(m, *ys):
    for y in ys:
        m.wally(g.window(), y, .95, 1.2, 1.6)
        g.light(m, .4, y - .1, 1.5, 1)


def screen(m, text, size=80, color='white'):
    m.wallx(board([text], 760, 300, '#17324a', color, size), .8, 1, 4.4, 1.4)


def turnstile():
    m = room('PORTARIA')
    windows(m, .7, 3.9)
    screen(m, 'CARTEIRINHA?', 70)
    g.rug(m, 1.2, 1.6, 1.3, 3.6, GREEN)
    g.rug(m, 3.5, 1.6, 1.3, 3.6, '#a9562f')
    for x in (.85, 2.65, 4.95):
        m.box(x, 2.6, 0, .35, 1.2, 1, '#4a443d', top=AMB)
    m.d.line([P(3.05, 3.2, .7), P(4.9, 3.2, .7)], fill=RED, width=9)
    for x, color, text in ((.85, GREEN, 'if'), (4.95, RED, 'else')):
        m.box(x + .1, 3.85, 0, .12, .12, 1.7, INK)
        tag(m, x + .16, 3.9, 1.7, 34, 32, text, color, 'white', 20)
    m.person('luca-maia', 1.9, 2, h=126)
    m.person('pedro-mary', 4.4, 5.5, True, h=126)
    m.plant(5.5, .6)
    return m


def printer():
    m = room('CRACHÁS')
    windows(m, .8, 3.9)
    screen(m, '1   2   3', 88, '#ffd36b')
    m.box(.8, 1.5, 0, 1.7, 1.3, 1.6, '#6d7d8b', top='#8b9aa7')
    plate(m, 'REPETIR 3×', .95, 2.8, 1.4, .9, .4, size=15)
    plate(m, '', 1.15, 2.8, 1, .45, .22)
    m.box(2.5, 1.85, .55, 2.9, .65, .18, '#4a443d')
    for x in (2.7, 5.1):
        m.box(x, 2.1, 0, .12, .12, .55, INK)
    for k in range(3):
        tag(m, 2.95 + k * .95, 2.2, .78, 17, 40, str(k + 1), 'white', INK, 21)
    g.rug(m, 2, 4.7, 3.8, 1.2, '#3d6b8f')
    for k, name in enumerate(('ana-elisa', 'carlos-vinicius', 'pedro-mary')):
        m.person(name, 2.6 + k * 1.25, 5.4, True, h=118)
    m.plant(.7, 5.5)
    return m


def storeroom():
    m = room('ALMOXARIFADO', 1.4, 3)
    windows(m, 3.9)
    m.box(.5, .25, 0, 3.4, .7, .12, WOOD)
    for x in (.5, 3.8):
        m.box(x, .25, .12, .1, .7, 2.1, WOOD)
    m.box(.5, .25, 1.15, 3.4, .7, .1, WOOD)
    for k, (text, color) in enumerate((('cabo', '#2f7fd0'), ('sensor', GREEN), ('placa', '#d9822b'))):
        m.box(.72 + k * 1.03, .35, 1.25, .86, .55, .72, color)
        plate(m, text, .76 + k * 1.03, .9, .78, 1.42, .3, WHITE, INK)
        plate(m, str(k), .92 + k * 1.03, .95, .46, .35, .5, AMB, INK, 24)
    g.rug(m, 1.6, 2.9, 3.2, 2, '#5b7f4b')
    m.person('maria-eduarda', 4.9, 1.3, h=126)
    m.desk(2.5, 3.1, 2.4, 1, False)
    x, y = P(4, 3.5, 1)
    m.d.rectangle((x - 54, y - 62, x + 58, y + 4), fill='white', outline=INK, width=3)
    m.d.rectangle((x - 54, y - 62, x + 58, y - 42), fill=AMB, outline=INK, width=3)
    m.d.text((x + 2, y - 52), 'FICHA', font=g.F(14), fill=INK, anchor='mm')
    for k, text in enumerate(('nome: Ana', 'turma: 1')):
        m.d.text((x - 46, y - 37 + k * 18), text, font=g.F(14), fill=INK)
    m.person('bruno-raphael', 2, 4.4, h=126)
    m.plant(.7, 5.4)
    return m


def workshop():
    m = room('OFICINA')
    windows(m, .7, 3.9)
    screen(m, '(a + b) ÷ 2')
    m.box(.3, 2.35, .5, 1.8, .7, .16, '#4a443d')
    m.box(3.9, 2.35, .5, 1.6, .7, .16, '#4a443d')
    for x in (.6, 5.2):
        m.box(x, 2.6, 0, .12, .12, .5, INK)
    for x, text in ((.36, '8'), (.98, '6')):
        m.box(x, 2.45, .66, .5, .5, .5, '#2f7fd0')
        plate(m, text, x + .06, 2.95, .38, .72, .38, WHITE, INK, 22)
    m.box(2.1, 1.9, 0, 1.8, 1.5, 1.75, AMB, top='#ffc64a')
    plate(m, 'media', 2.25, 3.4, 1.5, 1, .5, size=22)
    m.box(2.2, 2.3, 1.75, .35, .35, .45, '#6d7d8b')
    m.box(3.2, 2.3, 1.75, .35, .35, .3, '#6d7d8b')
    m.box(4.5, 2.45, .66, .6, .5, .55, GREEN)
    plate(m, '7.0', 4.54, 2.95, .52, .74, .38, WHITE, INK, 18)
    m.person('pedro-fernandes', 1.5, 5, h=126)
    m.person('andre', 5.3, 5.6, True, h=126)
    m.plant(.7, 5.5)
    return m


def robot(m, x, y, color, name):
    a, b = P(x + .35, y + .3)
    m.d.ellipse((a - 42, b - 16, a + 42, b + 20), fill='#cbbb9f')
    for d in (.08, .42):
        m.box(x + d, y + .15, 0, .2, .25, .4, '#4a443d')
    m.box(x, y, .4, .7, .55, .75, color)
    for d in (-.16, .71):
        m.box(x + d, y + .15, .55, .15, .25, .5, '#6d7d8b')
    plate(m, name, x + .03, y + .55, .64, .62, .34, WHITE, INK, 18)
    m.box(x + .08, y + .05, 1.17, .54, .45, .5, '#dfe5ea')
    for d in (.2, .45):
        a, b = P(x + d, y + .5, 1.46)
        m.d.rectangle((a - 5, b - 5, a + 5, b + 6), fill=INK)
    a, b = P(x + .35, y + .27, 1.67), P(x + .35, y + .27, 1.95)
    m.d.line([a, b], fill=INK, width=3)
    m.d.ellipse((b[0] - 6, b[1] - 6, b[0] + 6, b[1] + 6), fill=color, outline=INK, width=2)


def factory():
    m = room('ROBÔS')
    windows(m, .7, 3.9)
    m.wallx(board(['nome', 'falar()'], 760, 330, '#1d4f7c', '#e8f3ff', 50, 'class Robo'), .8, .95, 4.4, 1.5)
    m.box(1, 1.6, 0, 4.3, 1.3, .3, '#8f8b84', top='#b8b2a8')
    g.rug(m, 1.1, 3.3, 4, 1.8, '#3d6b8f')
    for x, color, name in ((1.5, AMB, 'Lia'), (3.6, '#2f7fd0', 'Max')):
        robot(m, x, 1.95, color, name)
    m.person('carlos-vinicius', 1.7, 4.6, h=126)
    m.person('ana-elisa', 4.7, 5.3, True, h=126)
    m.plant(.7, 5.5)
    return m


ROOMS = ('recepcao', 'armarios', 'cantina', turnstile, printer, storeroom, workshop, factory)


def thumbnail(position, source):
    if callable(source):
        im = source().im
    else:
        im = Image.open(LOGIC / f'{source}-fundo.webp').convert('RGBA')
        for part in ('atendente', 'visitante'):
            im.alpha_composite(Image.open(LOGIC / f'{source}-{part}.webp').convert('RGBA'))
    im = im.crop(im.getbbox())
    im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS).save(OUT / f'sala-{position}.webp', quality=86, method=6)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for index, source in enumerate(ROOMS, 1):
        thumbnail(index, source)
    maps = dict(wide=journey('computador', [(0, 18), (0, 9), (9, 9), (9, 0)], (2090, 800), (1262, 140)),
                tall=journey('celular', [(0, 0), (8.2, 0), (8.2, 12.4), (16.4, 12.4)], (1330, 1200), (565, 290)))
    (ROOT / 'frontend/app/modulos/nivelamento').mkdir(parents=True, exist_ok=True)
    (ROOT / 'frontend/app/modulos/nivelamento/journey-map.mjs').write_text(
        '/** Gerado por scripts/generate-journey-map.py. Posições em porcentagem da arte. */\nexport const journeyMaps = ' + json.dumps(maps, indent=2, ensure_ascii=False) + ';\n')
