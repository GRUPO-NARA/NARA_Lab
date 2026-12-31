#!/usr/bin/env python3
"""Gera a arte do mapa do Nivelamento: quatro paradas (computador e celular) e as miniaturas das oito salas.

Uso: python3 scripts/generate-journey-map.py   (requer Pillow e a fonte DejaVu; rode antes generate-logic-scenes.py)
Paradas fora de OPEN saem apagadas: ao publicar um submódulo, inclua o id em OPEN e gere de novo.
As miniaturas das oito salas usam a cena da própria aula.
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
OPEN = {'logic', 'github', 'fastapi'}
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


# --- Salas das aulas
def lesson_scenes():
    spec = importlib.util.spec_from_file_location('logic_scenes', ROOT / 'scripts/generate-logic-scenes.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def turnstile():
    """Na aula 4 a pessoa anda; na miniatura, ela aparece parada em frente à catraca."""
    logic = lesson_scenes()
    m, clerk, near = logic.turnstile_parts()
    m.im.alpha_composite(clerk.im)
    m.person('pedro-mary', *logic.PLACES['reader'], h=128)
    m.d.line([P(3.2, 2.25, .75), P(3.2, 3.75, .75)], fill=INK, width=9)
    m.d.line([P(3.2, 2.25, .75), P(3.2, 3.75, .75)], fill='#e2553b', width=5)
    m.im.alpha_composite(near.im)
    return m


def printer():
    """Na aula 5 a fila anda; na miniatura, as quatro pessoas esperam nos lugares 0 a 3."""
    logic = lesson_scenes()
    m = logic.printer_parts()
    screen_text = board(['range(4)', '0, 1, 2, 3'], 760, 300, '#17324a', 'white', 92)
    m.wallx(screen_text, .4, 1.15, 3.6, 1.4)
    for n, name in ((3, 'gilberto'), (2, 'pedro-mary'), (1, 'carlos-vinicius'), (0, 'ana-elisa')):
        m.person(name, *logic.QUEUE[f'p{n}'], h=128)
    return m


def storeroom():
    """Na aula 6 as caixas mudam com o programa; na miniatura, a prateleira aparece com as quatro peças da lista."""
    logic = lesson_scenes()
    m = logic.storeroom_parts()
    m.wally(board(['pecas[2]', 'placa'], 760, 300, '#17324a', 'white', 92), .4, 1.15, 3.6, 1.4)
    box = logic.BOX
    for k, (text, color) in enumerate((('cabo', '#2f7fd0'), ('sensor', GREEN), ('placa', '#d9822b'), ('motor', '#8a5bb0'))):
        x, front = logic.SLOTS[k] + .08, box['y'] + box['depth']
        m.box(x, box['y'], box['z'], box['width'], box['depth'], box['height'], color)
        plate(m, text, x + .04, front, box['width'] - .08, box['z'] + .16, .34, WHITE, INK)
        plate(m, str(k), x + .1, 1.05, box['width'] - .2, .74, .34, AMB, INK, 24)
    m.person('maria-eduarda', *logic.STORE['s2'], h=128)
    m.person('bruno-raphael', *logic.STORE['counter'], h=128)
    return m


def workshop():
    """Na aula 7 os valores mudam com o programa; na miniatura, a máquina já devolveu a média de 8 e 6."""
    logic = lesson_scenes()
    m = logic.workshop_parts()
    m.wallx(board(['media(8, 6)', '7.0'], 760, 300, '#17324a', 'white', 92), .4, 1.15, 3.6, 1.4)
    plate(m, 'media', 2.02, 2.9, 1.26, .78, .42, INK, AMB, 20)
    cargo = logic.CARGO
    boxes = [(x, cargo['width'], text, '#2f7fd0') for x, text in zip(cargo['inputs'], '86')] + [(cargo['result'], .78, '7.0', GREEN)]
    for x, width, text, color in boxes:
        m.box(x, cargo['y'], cargo['z'], width, cargo['depth'], cargo['height'], color)
        plate(m, text, x + .04, cargo['y'] + cargo['depth'], width - .08, cargo['z'] + .08, .35, WHITE, INK, 20)
    m.person('andre', *logic.SHOP['out'], h=128)
    m.person('ana-elisa', *logic.SHOP['q1'], h=128)
    m.person('carlos-vinicius', *logic.SHOP['q2'], h=128)
    return m


def factory():
    """Na aula 8 os robôs andam; na miniatura, dois já trabalham e o terceiro espera a vez."""
    logic = lesson_scenes()
    m, spots = logic.factory_parts(), logic.FACTORY
    m.wallx(board(['robo.trabalhar()', 'pinta'], 760, 300, '#17324a', 'white', 80), .9, 1.15, 4.2, 1.4)
    for place, name in (('paint0', 'Lia'), ('deliver0', 'Beto'), ('q0', 'Max')):
        logic.robot(m, *spots[place], name)
    return m


def studio():
    """Na aula, as pessoas levam os arquivos; na miniatura, uma está no palco e duas esperam na pasta."""
    logic = lesson_scenes()
    (m, front), spots = logic.studio_parts(), logic.STUDIO
    m.wallx(board(['git commit', '7c1f0a2'], 760, 300, '#17324a', 'white', 80), .9, 1.15, 4.2, 1.4)
    m.wally(board(['7c1f0a2'], 300, 160, '#fffdf8', g.INK, 54), 3.3, 1.35, 2, 1.1)
    for person, place in (('bruno-raphael', 's1'), ('andre', 'f0'), ('gilberto', 'f2')):
        m.person(person, *spots[place])
    m.im.alpha_composite(front.im)
    return m


def archive():
    """Na aula 2 os arquivos mudam de situação; na miniatura, a mesa compara as versões e a senha está fora da lista."""
    logic = lesson_scenes()
    m, spots, sheet = logic.archive_parts(), logic.ARCHIVE, logic.SHEET
    m.wallx(board(['git diff', '1 linha mudou'], 760, 300, '#17324a', 'white', 80), .9, 1.15, 4.2, 1.4)
    for (y, z), text in zip(logic.SHELVES, ('7c1f0a2', 'b4ce1d7')):
        m.wally(board([text], 300, 108, '#fffdf8', INK, 52), y, z, *logic.SHELF)
    front(m, board(['- numero = 7', '+ numero = 70'], 560, 172, size=58), sheet['x'], sheet['y'], sheet['width'], sheet['z'], sheet['height'])
    for person, place in (('bruno-raphael', 'd0'), ('andre', 'f1'), ('gilberto', 'g2')):
        m.person(person, *spots[place])
    return m


def post_office():
    """Na aula 3 as pessoas levam os pacotes; na miniatura, cada lugar já tem alguns."""
    logic = lesson_scenes()
    back, clerk = logic.post_parts()
    m, spots, size = back, logic.POST, logic.PARCEL
    m.wallx(board(['git push', '3 commits'], 760, 300, '#17324a', 'white', 80), .9, 1.15, 4.2, 1.4)
    m.im.alpha_composite(clerk.im)
    for place in ('computer', 'friend', 'github'):
        for x, y, z in logic.PILES[place][:3]:
            m.box(x, y, z, size, size, .34, '#d9a45a')
    for person, place in (('pedro-fernandes', 'counter'), ('andre', 'home')):
        m.person(person, *spots[place])
    return m


def benches():
    """Na aula 4 a pessoa troca de bancada; na miniatura, cada uma já tem as suas peças."""
    logic = lesson_scenes()
    m, spots, s = logic.benches_parts(), logic.BENCHES, logic.SLOT
    m.wallx(board(['git merge', 'dicas'], 760, 280, '#17324a', 'white', 80), .9, 1.25, 4.2, 1.3)
    for k, color in enumerate(('#d9a45a', AMB, AMB)):
        m.box(s['inset'], logic.slot(k), s['z'], s['depth'], s['width'], s['height'], color)
    for k, color in enumerate(('#d9a45a', '#6bb44b')):
        m.box(logic.slot(k), s['inset'], s['z'], s['width'], s['depth'], s['height'], color)
    for person, place in (('carlos-vinicius', 'home'), ('maria-eduarda', 'main')):
        m.person(person, *spots[place])
    return m


def review_room():
    """Na aula 5 a tarefa anda pelo quadro; na miniatura, a proposta está na mesa e o colega a revisa."""
    logic = lesson_scenes()
    m, spots, t, s = logic.review_parts(), logic.REVIEW, logic.TABLE, logic.SHELF_MAIN
    m.wallx(board(['pull request', '#2'], 760, 280, '#17324a', 'white', 80), .9, 1.25, 4.2, 1.3)
    m.box(s['x'], s['y'], s['z'], s['width'], s['depth'], s['height'], '#d9a45a')
    m.box(t['x'] + .2, t['y'] + .3, t['height'], .9, .7, .34, '#6bb44b')
    for person, place in (('ana-elisa', 'table'), ('gilberto', 'review')):
        m.person(person, *spots[place])
    return m


def practice_room():
    """A prática acontece no GitHub de verdade; a miniatura mostra o projeto entregue, com tudo na main."""
    logic = lesson_scenes()
    m, spots, s = logic.review_parts(), logic.REVIEW, logic.SHELF_MAIN
    m.wallx(board(['seu projeto', 'no GitHub'], 760, 280, '#17324a', 'white', 80), .9, 1.25, 4.2, 1.3)
    for k, color in enumerate(('#d9a45a', '#6bb44b', '#6bb44b')):
        m.box(s['x'] + k * s['step'], s['y'], s['z'], s['width'], s['depth'], s['height'], color)
    m.person('maria-eduarda', *spots['desk'])
    return m


def library_room(lines, clerk, visitor, parcel=False):
    """As cinco aulas de FastAPI usam a biblioteca; muda o que está no painel e quem está onde."""
    def draw():
        logic = lesson_scenes()
        (m, desk), spots, c = logic.library_parts(), logic.LIBRARY, logic.COUNTER
        m.wallx(board(lines, 760, 280, '#17324a', 'white', 80), .9, 1.15, 4.2, 1.4)
        m.person('maria-eduarda', *spots[clerk])
        m.im.alpha_composite(desk.im)
        if parcel:
            m.box(c['x'] + .12, 3.1, c['height'], .42, .6, .3, '#6bb44b')
        m.person('andre', *spots[visitor])
        return m
    return draw


API_ROOMS = (library_room(['GET /livros', '200 OK'], 'desk', 'counter'), library_room(['/livros/2', 'O Quinze'], 'shelf', 'counter'),
             library_room(['POST /livros', '201 Created'], 'desk', 'counter', True), library_room(['empréstimos', 'devolvido'], 'desk', 'home'),
             library_room(['API pública', 'dados abertos'], 'desk', 'counter', True))
GIT_ROOMS = (studio, archive, post_office, benches, review_room, practice_room)
ROOMS = ('recepcao', 'armarios', 'cantina', turnstile, printer, storeroom, workshop, factory)


def thumbnail(name, source):
    if callable(source):
        im = source().im
    else:
        im = Image.open(LOGIC / f'{source}-fundo.webp').convert('RGBA')
        for part in ('atendente', 'visitante'):
            im.alpha_composite(Image.open(LOGIC / f'{source}-{part}.webp').convert('RGBA'))
    im = im.crop(im.getbbox())
    im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS).save(OUT / f'{name}.webp', quality=86, method=6)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for prefix, rooms in (('sala', ROOMS), ('github', GIT_ROOMS), ('fastapi', API_ROOMS)):
        for index, source in enumerate(rooms, 1):
            thumbnail(f'{prefix}-{index}', source)
    maps = dict(wide=journey('computador', [(0, 18), (0, 9), (9, 9), (9, 0)], (2090, 800), (1262, 140)),
                tall=journey('celular', [(0, 0), (8.2, 0), (8.2, 12.4), (16.4, 12.4)], (1330, 1200), (565, 290)))
    (ROOT / 'frontend/app/modulos/nivelamento').mkdir(parents=True, exist_ok=True)
    (ROOT / 'frontend/app/modulos/nivelamento/journey-map.mjs').write_text(
        '/** Gerado por scripts/generate-journey-map.py. Posições em porcentagem da arte. */\nexport const journeyMaps = ' + json.dumps(maps, indent=2, ensure_ascii=False) + ';\n')
