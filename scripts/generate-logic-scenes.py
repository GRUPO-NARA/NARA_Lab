#!/usr/bin/env python3
"""Gera a arte das aulas de Lógica com o mesmo desenho do mapa do projeto final.

Uso: python3 scripts/generate-logic-scenes.py
Cada sala tem três camadas do mesmo tamanho: fundo, atendente e visitante. Os textos que mudam (painéis e
armários) ficam entre o fundo e as pessoas e são escritos pela página. A partir da catraca, a pessoa anda: em vez
da camada visitante há os pontos do piso (places) e, na catraca, a frente, desenhada por cima dela. Na biblioteca, o
balcão fica entre a atendente e o visitante.
"""
import importlib.util
import json
import pathlib
import sys
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'frontend/public/scenarios/logic'
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('case_map', ROOT / 'scripts/generate-case-map.py')
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
PANEL = (440, 150)  # medida do painel usada pelo texto em SVG


def screen():
    im = Image.new('RGBA', (760, 330), g.INK)
    d = ImageDraw.Draw(im)
    d.rectangle((14, 14, 745, 315), fill='#17324a')
    for y in range(20, 315, 9):
        d.line([(14, y), (745, y)], fill='#1b3a55', width=2)
    return im


def reception():
    back, clerk, visitor = g.M(), g.M(), g.M()
    g.shell(back, 0, 0)
    g.rug(back, 2, 2.9, 2.9, 2.2, '#3d6b8f')
    g.light(back, .4, .6, 1.6, 1.1)
    back.wallx(g.sign('RECEPÇÃO', 150, 28, g.AMB, g.INK, 18), 1.75, 2.58, 2.4, .38)
    back.wallx(screen(), .8, .9, 4.4, 1.5)
    door = Image.new('RGBA', (200, 300), g.INK)
    d = ImageDraw.Draw(door)
    for x in (10, 104):
        d.rectangle((x, 10, x + 86, 290), fill='#ffd98a')
        d.rectangle((x + 8, 20, x + 30, 280), fill='#ffe9b8')
    d.rectangle((88, 140, 94, 180), fill=g.AMB)
    d.rectangle((106, 140, 112, 180), fill=g.AMB)
    back.wally(door, 3.6, 0, 1.8, 2.35)
    back.wally(g.sign('ENTRADA', 90, 26, g.AMB, g.INK, 14), 3.8, 2.45, 1.4, .42)
    back.wally(g.window(), .7, .95, 1.2, 1.6)
    back.chair(.5, 1.1, '#2d62b0')
    back.chair(.5, 2.1, '#2d62b0')
    back.plant(.7, 5.4)
    clerk.plant(5.45, .6)
    clerk.person('maria-eduarda', 3.5, 1.75, h=132)
    clerk.box(1.9, 2.15, 0, 2.9, .7, 1, g.WHITE, top=g.WOOD)
    clerk.monitor(2.1, 2.3, 1)
    clerk.box(4.1, 2.3, 1, .4, .35, .1, g.WHITE)
    clerk.quad(g.sign('SEJA BEM-VINDO', 150, 30, g.INK, g.AMB, 14), (g.P(2.1, 2.85, .72), g.P(4.6, 2.85, .72), g.P(2.1, 2.85, .27)))
    visitor.person('ana-elisa', 3.4, 4.3, True, h=132)
    scene = export('recepcao', dict(fundo=back, atendente=clerk, visitante=visitor))
    return dict(**scene['size'], layers=scene['layers'], panel=dict(width=PANEL[0], height=PANEL[1], matrix=scene['plane']((.8, 0, 2.4), (5.2, 0, 2.4), (.8, 0, .9), PANEL)),
                visitor=scene['point'](3.4, 4.3, 0))


def lockers():
    """Os armários saem vazios: etiqueta, valor e tipo são escritos pela página quando a variável é criada."""
    back, helper, visitor = g.M(), g.M(), g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('ARMÁRIOS', 150, 24, g.AMB, g.INK, 17), 1.75, 2.6, 2.4, .37)
    for y in (1, 3.6):
        back.wally(g.window(), y, .95, 1.2, 1.6)
        g.light(back, .4, y - .1, 1.5, 1)
    g.rug(back, 1.4, 3, 3.6, 2, '#3d6b8f')
    doors = (('nome', '#2f7fd0'), ('idade', '#4f9a3a'), ('altura', '#d9822b'), ('caloura', '#8a5bb0'))
    for k, (_, color) in enumerate(doors):
        x = .75 + k * 1.25
        back.box(x, .25, 0, 1.15, .75, 2.15, color)
        for z, h, plate in ((1.68, .32, g.WHITE), (.95, .55, g.INK), (.42, .3, '#f4eadb')):
            back.quad(Image.new('RGBA', (66, round(h * 70)), plate), (g.P(x + .1, 1, z + h), g.P(x + 1.05, 1, z + h), g.P(x + .1, 1, z)))
    back.plant(.7, 5.4)
    helper.person('andre', 1.7, 3.5, h=128)
    visitor.person('ana-elisa', 3.9, 4, True, h=128)
    scene = export('armarios', dict(fundo=back, atendente=helper, visitante=visitor))
    door = (115, 215)
    return dict(**scene['size'], layers=scene['layers'], door=dict(width=door[0], height=door[1]), visitor=scene['point'](3.9, 4, 0),
                lockers=[dict(name=name, matrix=scene['plane']((.75 + k * 1.25, 1, 2.15), (1.9 + k * 1.25, 1, 2.15), (.75 + k * 1.25, 1, 0), door)) for k, (name, _) in enumerate(doors)])


def cafeteria():
    """O painel do caixa sai vazio; a conta e o resultado são escritos pela página."""
    back, clerk, visitor = g.M(), g.M(), g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('CANTINA', 150, 24, g.AMB, g.INK, 17), 1.75, 2.6, 2.4, .37)
    back.wallx(screen(), .8, .9, 4.4, 1.5)
    back.wally(menu(('SUCO', 'R$ 5'), ('PASTEL', 'R$ 8')), .4, 1.05, 1.9, 1.4)
    back.wally(g.window(), 4.5, .95, 1.1, 1.6)
    g.light(back, .4, 4.3, 1.5, 1)
    back.box(.15, 3.3, 0, .7, .95, 1.7, '#c23b22')
    back.quad(g.window(), (g.P(.85, 4.15, 1.55), g.P(.85, 3.4, 1.55), g.P(.85, 4.15, .4)))
    g.rug(back, 2, 3.4, 2.9, 1.8, '#5b7f4b')
    back.plant(.7, 5.4)
    clerk.plant(5.45, .6)
    clerk.person('julio-cesar', 3.6, 1.75, h=128)
    clerk.box(1.9, 2.15, 0, 3, .75, 1, g.WHITE, top=g.WOOD)
    clerk.monitor(2.05, 2.3, 1)
    for x in (3.05, 3.4):  # os dois sucos e o pastel do pedido
        clerk.box(x, 2.5, 1, .2, .2, .36, g.AMB)
    clerk.box(3.95, 2.4, 1, .5, .4, .13, '#d9a45a')
    clerk.quad(g.sign('CAIXA', 150, 30, g.INK, g.AMB, 17), (g.P(2.1, 2.9, .72), g.P(4.7, 2.9, .72), g.P(2.1, 2.9, .27)))
    visitor.person('gilberto', 3.5, 4.4, True, h=128)
    scene = export('cantina', dict(fundo=back, atendente=clerk, visitante=visitor))
    return dict(**scene['size'], layers=scene['layers'], panel=dict(width=PANEL[0], height=PANEL[1], matrix=scene['plane']((.8, 0, 2.4), (5.2, 0, 2.4), (.8, 0, .9), PANEL)),
                visitor=scene['point'](3.5, 4.4, 0))


PLACES = dict(door=(.7, 3), reader=(2.2, 3), back=(1.75, 3), recharge=(1.75, 5), inside=(4.9, 3))


def turnstile_parts():
    """Portaria sem a pessoa: ela anda entre a atendente (atrás) e a frente (catraca mais próxima)."""
    back, clerk, front = g.M(), g.M(), g.M()
    g.shell(back, 0, 0)
    g.rug(back, 3.7, 2.3, 2, 1.4, '#5b7f4b')
    g.rug(back, .5, 2.3, 2.3, 1.4, '#3d6b8f')
    back.wallx(g.sign('PORTARIA', 150, 24, g.AMB, g.INK, 17), 1.05, 2.66, 2.3, .32)
    back.wallx(screen(), .3, 1.1, 3.8, 1.5)
    door = Image.new('RGBA', (160, 230), g.INK)
    d = ImageDraw.Draw(door)
    d.rectangle((8, 8, 152, 230), fill='#ffd98a')
    d.rectangle((18, 18, 50, 230), fill='#ffe9b8')
    back.wally(door, 2.2, 0, 1.6, 2.2)
    back.wally(g.sign('ENTRADA', 90, 24, g.AMB, g.INK, 14), 2.3, 2.3, 1.4, .36)
    back.wally(g.window(), .5, .95, 1.2, 1.6)
    back.box(.25, 4.55, 0, .6, .8, 1.75, g.AMB)
    back.quad(g.sign('RECARGA', 80, 26, g.INK, g.WHITE, 14), (g.P(.85, 5.3, 1.6), g.P(.85, 4.6, 1.6), g.P(.85, 5.3, 1.32)))
    back.quad(Image.new('RGBA', (60, 60), '#17324a'), (g.P(.85, 5.22, 1.2), g.P(.85, 4.68, 1.2), g.P(.85, 5.22, .7)))
    for y in (.15, 1.05):
        rail(back, y, .85)
    gate(back, 1.85)
    clerk.person('luca-maia', 5.35, 1.2, h=128)
    gate(front, 3.75)
    for y in (4.25, 5.1):
        rail(front, y, .8)
    return back, clerk, front


def rail(m, y, length):
    for dy in (0, length - .08):
        m.box(3.2, y + dy, 0, .08, .08, .85, '#4a443d')
    for z in (.4, .77):
        m.box(3.2, y, z, .08, length, .08, '#8b9aa7')


def gate(m, y):
    m.box(2.65, y, 0, 1.15, .4, 1, '#4a443d', top=g.AMB)
    m.box(2.8, y + .08, 1, .3, .24, .06, g.INK)


def turnstile():
    """Portaria: painel, luz e barra são desenhados pela página; places são os pontos do piso em que a pessoa para."""
    back, clerk, front = turnstile_parts()
    scene = export('catraca', dict(fundo=back, atendente=clerk, frente=front))
    panel = (380, 150)
    spots = {name: scene['point'](x, y, 0) for name, (x, y) in PLACES.items()}
    bar = lambda *points: [scene['point'](*p) for p in points]
    return dict(**scene['size'], layers=scene['layers'], panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.3, 0, 2.6), (4.1, 0, 2.6), (.3, 0, 1.1), panel)),
                visitor=spots['reader'], clerk=scene['point'](5.35, 1.2, 0), places=spots,
                bar=dict(closed=bar((3.2, 2.25, .75), (3.2, 3.75, .75)), open=bar((3.2, 2.27, .75), (4.5, 2.27, .75))), light=scene['point'](3.5, 2.05, 1.06))


# Lugares 0 a 3 da fila, a ponta da esteira e as duas portas.
QUEUE = dict(p0=(4.5, 5), p1=(3.35, 5), p2=(2.2, 5), p3=(1.05, 5), printer=(4.65, 3), door=(.25, 5), exit=(5.15, .3))


def doorway(size):
    im = Image.new('RGBA', size, g.INK)
    d = ImageDraw.Draw(im)
    d.rectangle((8, 8, size[0] - 8, size[1]), fill='#ffd98a')
    d.rectangle((18, 18, 50, size[1]), fill='#ffe9b8')
    return im


def printer_parts():
    """Sala da impressora sem as pessoas: elas entram por uma porta, buscam o crachá na esteira e saem pela outra."""
    back = g.M()
    g.shell(back, 0, 0)
    g.rug(back, .4, 4.45, 4.9, 1, '#3d6b8f')
    back.wallx(g.sign('CRACHÁS', 150, 24, g.AMB, g.INK, 17), 1.05, 2.66, 2.3, .32)
    back.wallx(screen(), .3, 1.1, 3.8, 1.5)
    back.wallx(doorway((150, 230)), 4.55, 0, 1.2, 2.2)
    back.wallx(g.sign('SAÍDA', 80, 24, g.AMB, g.INK, 14), 4.6, 2.3, 1.1, .36)
    back.wally(doorway((160, 230)), 4.2, 0, 1.5, 2.2)
    back.wally(g.sign('ENTRADA', 90, 24, g.AMB, g.INK, 14), 4.25, 2.3, 1.4, .36)
    for y in (.5, 2.3):
        back.wally(g.window(), y, .95, 1.2, 1.6)
    back.box(.7, 1.5, 0, 1.5, 1.3, 1.45, '#6d7d8b', top='#8b9aa7')
    back.quad(g.sign('IMPRESSORA', 150, 30, g.INK, g.AMB, 17), (g.P(.8, 2.8, 1.25), g.P(2.1, 2.8, 1.25), g.P(.8, 2.8, .92)))
    back.quad(Image.new('RGBA', (90, 24), g.INK), (g.P(1, 2.8, .72), g.P(1.9, 2.8, .72), g.P(1, 2.8, .58)))
    for x in (2.4, 4):
        back.box(x, 2.05, 0, .12, .12, .5, g.INK)
    back.box(2.2, 1.8, .5, 2.05, .65, .16, '#4a443d')
    return back


def printer():
    """Painel, números do chão, luz e crachás são desenhados pela página; places são os pontos em que as pessoas param."""
    scene = export('impressora', dict(fundo=printer_parts()))
    panel = (380, 150)
    spots = {name: scene['point'](x, y, 0) for name, (x, y) in QUEUE.items()}
    tile = (70, 40)
    return dict(**scene['size'], layers=scene['layers'], pace=1.25, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.3, 0, 2.6), (4.1, 0, 2.6), (.3, 0, 1.1), panel)),
                visitor=spots['p0'], places=spots, light=scene['point'](1.45, 2.15, 1.45), belt=[scene['point'](2.4, 2.12, .66), scene['point'](4.05, 2.12, .66)],
                tiles=dict(width=tile[0], height=tile[1], matrix=[scene['plane']((QUEUE[f'p{n}'][0] - .35, 5.52, 0), (QUEUE[f'p{n}'][0] + .35, 5.52, 0), (QUEUE[f'p{n}'][0] - .35, 5.94, 0), tile) for n in range(4)]))


# Quatro vagas da prateleira e os pontos do piso: em frente a cada vaga, o balcão e a porta.
SLOTS = [.35 + k * .95 for k in range(4)]
STORE = dict(home=(5.45, 5.2), **{f's{k}': (x + 2.65, 3.2) for k, x in enumerate(SLOTS)}, desk=(3.4, 3.35), counter=(2.75, 5.25), door=(.25, 5.25), exit=(.25, 5.25))
BOX = dict(width=.75, depth=.55, height=.68, y=.4, z=1.27)


def storeroom_parts():
    """Almoxarifado sem caixas nem pessoas: a página desenha as duas coisas, porque mudam durante o programa."""
    back = g.M()
    g.shell(back, 0, 0)
    g.rug(back, .4, 4.75, 3.4, 1, '#3d6b8f')
    back.wallx(g.sign('ALMOXARIFADO', 190, 24, g.AMB, g.INK, 17), .9, 2.62, 3, .34)
    back.wally(screen(), .3, 1.1, 3.8, 1.5)
    back.wally(doorway((160, 230)), 4.5, 0, 1.4, 2.2)
    back.wally(g.sign('BALCÃO', 90, 24, g.AMB, g.INK, 14), 4.55, 2.3, 1.3, .36)
    back.box(.2, .25, 0, 4.05, .8, .12, g.WOOD)
    for x in (.2, 4.15):
        back.box(x, .25, .12, .1, .8, 2.1, g.WOOD)
    back.box(.2, .25, 1.13, 4.05, .8, .12, g.WOOD)
    back.box(1.5, 4.1, 0, 1.9, .6, .85, g.WHITE, top=g.WOOD)
    back.quad(g.sign('PEDIDOS', 150, 30, g.INK, g.AMB, 17), (g.P(1.75, 4.7, .62), g.P(3.15, 4.7, .62), g.P(1.75, 4.7, .27)))
    back.plant(5.4, .6)
    return back


def storeroom():
    """slots traz, para cada vaga, os contornos da caixa e as superfícies da etiqueta e da placa."""
    scene = export('almoxarifado', dict(fundo=storeroom_parts()))
    panel, label, plate = (380, 150), (90, 40), (60, 34)
    spots = {name: scene['point'](x, y, 0) for name, (x, y) in STORE.items()}
    w, d, h, y, z = (BOX[k] for k in ('width', 'depth', 'height', 'y', 'z'))
    outline = lambda *points: [scene['point'](*p) for p in points]
    slots = []
    for x in SLOTS:
        x += .08
        slots.append(dict(
            front=outline((x, y + d, z), (x + w, y + d, z), (x + w, y + d, z + h), (x, y + d, z + h)),
            side=outline((x + w, y, z), (x + w, y + d, z), (x + w, y + d, z + h), (x + w, y, z + h)),
            top=outline((x, y, z + h), (x + w, y, z + h), (x + w, y + d, z + h), (x, y + d, z + h)),
            label=scene['plane']((x + .04, y + d, z + .5), (x + w - .04, y + d, z + .5), (x + .04, y + d, z + .16), label),
            plate=scene['plane']((x + .1, 1.05, 1.08), (x + w - .1, 1.05, 1.08), (x + .1, 1.05, .74), plate)))
    return dict(**scene['size'], layers=scene['layers'], pace=1.25, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((0, 4.1, 2.6), (0, .3, 2.6), (0, 4.1, 1.1), panel)),
                visitor=spots['counter'], places=spots, label=dict(width=label[0], height=label[1]), plate=dict(width=plate[0], height=plate[1]), slots=slots)


# Lados da máquina, fila e portas da oficina; caixas sobre as esteiras: duas de entrada e uma de saída.
SHOP = dict(home=(3.2, 5.1), q0=(4.3, 5.1), q1=(3.2, 5.1), q2=(2.1, 5.1), door=(.25, 5.1), exit=(5.2, .3), **{'in': (.95, 3.75), 'out': (5.55, 2.65)})
CARGO = dict(inputs=(.42, 1.18), result=3.38, y=2.1, depth=.5, z=.66, width=.6, height=.5)


def cargo(x, width):
    """Contornos de uma caixa da esteira, na ordem frente, lado e tampa."""
    y, z, front, top = CARGO['y'], CARGO['z'], CARGO['y'] + CARGO['depth'], CARGO['z'] + CARGO['height']
    return dict(front=[(x, front, z), (x + width, front, z), (x + width, front, top), (x, front, top)],
                side=[(x + width, y, z), (x + width, front, z), (x + width, front, top), (x + width, y, top)],
                top=[(x, y, top), (x + width, y, top), (x + width, front, top), (x, front, top)])


def workshop_parts():
    """Oficina sem caixas, nome da máquina nem pessoas: a página desenha tudo isso, porque muda durante o programa."""
    back = g.M()
    g.shell(back, 0, 0)
    g.rug(back, .4, 4.6, 4.6, 1, '#3d6b8f')
    back.wallx(g.sign('OFICINA', 150, 24, g.AMB, g.INK, 17), 1.05, 2.66, 2.3, .32)
    back.wallx(screen(), .3, 1.1, 3.8, 1.5)
    back.wallx(doorway((150, 230)), 4.55, 0, 1.2, 2.2)
    back.wallx(g.sign('SAÍDA', 80, 24, g.AMB, g.INK, 14), 4.6, 2.3, 1.1, .36)
    back.wally(doorway((160, 230)), 4.35, 0, 1.5, 2.2)
    back.wally(g.sign('ENTRADA', 90, 24, g.AMB, g.INK, 14), 4.4, 2.3, 1.4, .36)
    for y in (.5, 2.4):
        back.wally(g.window(), y, .95, 1.2, 1.6)
    for x in (.5, 4.05):
        back.box(x, 2.3, 0, .12, .12, .5, g.INK)
    back.box(.3, 2, .5, 1.7, .7, .16, '#4a443d')
    back.box(3.3, 2, .5, 1, .7, .16, '#4a443d')
    back.box(1.95, 1.6, 0, 1.4, 1.3, 1.45, g.AMB, top='#ffc64a')
    back.quad(Image.new('RGBA', (90, 24), g.INK), (g.P(2.2, 2.9, .42), g.P(3.1, 2.9, .42), g.P(2.2, 2.9, .28)))
    back.box(2.95, 1.75, 1.45, .25, .25, .4, '#6d7d8b')
    return back


def workshop():
    scene = export('oficina', dict(fundo=workshop_parts()))
    panel, name, label, tag = (380, 150), (120, 40), (80, 40), (90, 34)
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in SHOP.items()}
    front, z = CARGO['y'] + CARGO['depth'], CARGO['z']

    def box(x, width):
        outline = {face: [scene['point'](*p) for p in points] for face, points in cargo(x, width).items()}
        return dict(**outline, label=scene['plane']((x + .04, front, z + .43), (x + width - .04, front, z + .43), (x + .04, front, z + .08), label))
    inputs = [dict(**box(x, CARGO['width']), tag=scene['plane']((x - .06, 2.7, .48), (x + CARGO['width'] + .06, 2.7, .48), (x - .06, 2.7, .2), tag)) for x in CARGO['inputs']]
    return dict(**scene['size'], layers=scene['layers'], pace=1.25, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.3, 0, 2.6), (4.1, 0, 2.6), (.3, 0, 1.1), panel)),
                visitor=spots['home'], places=spots, light=scene['point'](2.35, 2.2, 1.45), name=dict(width=name[0], height=name[1], matrix=scene['plane']((2.02, 2.9, 1.2), (3.28, 2.9, 1.2), (2.02, 2.9, .78), name)),
                label=dict(width=label[0], height=label[1]), tag=dict(width=tag[0], height=tag[1]), inputs=inputs, result=box(CARGO['result'], .78))


FACTORY = dict(q0=(4.5, 4.9), q1=(3.1, 4.9), q2=(1.7, 4.9), door=(.25, 4.9), paint0=(.8, 1.95), paint1=(1.75, 1.95), deliver0=(2.95, 1.95), deliver1=(3.9, 1.95), wait=(5.1, 1.95))
POSTS = (('PINTURA', .3, 1.95, '#d9822b'), ('ENTREGA', 2.45, 1.95, '#4f9a3a'), ('ESPERA', 4.6, 1.1, '#8d99a6'))
ROBOTS = {'Beto': '#2f7fd0', 'Lia': g.AMB, 'Max': '#8a5bb0'}


def robot(m, x, y, name, plate=None):
    """Robô com os pés no ponto x, y do piso; o nome no peito é o atributo nome."""
    x, y, color = x - .35, y - .3, ROBOTS[name]
    for d in (.08, .42):
        m.box(x + d, y + .15, 0, .2, .25, .4, '#4a443d')
    m.box(x, y, .4, .7, .55, .75, color)
    for d in (-.16, .71):
        m.box(x + d, y + .15, .55, .15, .25, .5, '#6d7d8b')
    m.wallx(g.sign(plate or name, 45, 24, g.WHITE, g.INK, 18), x + .03, .62, .64, .34, y + .55)
    m.box(x + .08, y + .05, 1.17, .54, .45, .5, '#dfe5ea')
    for d in (.2, .45):
        a, b = g.P(x + d, y + .5, 1.46)
        m.d.rectangle((a - 5, b - 5, a + 5, b + 6), fill=g.INK)
    a, b = g.P(x + .35, y + .27, 1.67), g.P(x + .35, y + .27, 1.95)
    m.d.line([a, b], fill=g.INK, width=3)
    m.d.ellipse((b[0] - 6, b[1] - 6, b[0] + 6, b[1] + 6), fill=color, outline=g.INK, width=2)


def robot_sprites():
    """Um robô por arquivo, no quadro de 300 × 300 das pessoas, com os pés em 49% da largura e 88% da altura. A versão novo ainda não tem nome."""
    side = 300 / 284 * 128 * 1.02
    for name, plate, end in [(name, *version) for name in ROBOTS for version in ((name, ''), ('?', '-novo'))]:
        m = g.M()
        robot(m, 3, 3, name, plate)
        x, y = g.P(3, 3)
        left, top = x - side * .49, y - side * .88
        m.im.transform((300, 300), Image.AFFINE, (side / 300, 0, left, 0, side / 300, top), Image.BICUBIC).save(OUT / f'robo-{name.lower()}{end}.webp', quality=90, method=6)


def factory_parts():
    """Fábrica com os três postos, sem robôs: a página os desenha, porque chegam, andam e perdem bateria."""
    back = g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('FÁBRICA DE ROBÔS', 200, 24, g.AMB, g.INK, 17), 1.35, 2.66, 3.3, .32)
    back.wallx(screen(), .8, 1.1, 4.4, 1.5)
    back.wally(doorway((160, 230)), 4.15, 0, 1.5, 2.2)
    back.wally(g.sign('MONTAGEM', 100, 24, g.AMB, g.INK, 14), 4.15, 2.3, 1.5, .36)
    for y in (.5, 2.4):
        back.wally(g.window(), y, .95, 1.2, 1.6)
    g.rug(back, .4, 4.4, 4.8, 1, '#3d6b8f')
    for name, x, width, color in POSTS:
        g.rug(back, x, 1.3, width, 1.3, color)
        back.quad(g.sign(name, round(width * 70), 26, g.INK, g.AMB, 15), (g.P(x, 2.7), g.P(x + width, 2.7), g.P(x, 3.1)))
    return back


def factory():
    robot_sprites()
    scene, panel = export('fabrica', dict(fundo=factory_parts())), (440, 150)
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in FACTORY.items()}
    return dict(**scene['size'], layers=scene['layers'], pace=1.25, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.1), panel)), visitor=spots['q0'], places=spots)


# Estúdio de fotos: a pasta fica na frente, o palco no meio e o histórico na parede da esquerda.
STUDIO = dict(f0=(1.9, 4.85), f1=(3.65, 4.85), f2=(5.4, 4.85), s0=(1.9, 2.4), s1=(3.65, 2.4), s2=(5.4, 2.4), door=(.25, 4.85), exit=(.25, 4.85))
STAGE_HEIGHT = .2
FRAMES = ((3.2, 2.2), (.6, 2.2))  # y e largura; o primeiro commit fica à esquerda


def tripod(m, x, y):
    """Câmera vista de trás, virada para o palco."""
    for dx, dy in ((-.3, .15), (.3, .15), (0, -.25)):
        m.d.line([g.P(x, y, .95), g.P(x + dx, y + dy)], fill=g.INK, width=5)
    m.box(x - .28, y - .16, .95, .56, .32, .42, '#4a443d')
    m.box(x - .1, y - .1, 1.37, .2, .2, .12, g.AMB)


def studio_parts():
    back, front = g.M(), g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('ESTÚDIO DE FOTOS', 200, 24, g.AMB, g.INK, 17), 1.35, 2.66, 3.3, .32)
    back.wallx(screen(), .8, 1.1, 4.4, 1.5)
    back.wally(g.sign('HISTÓRICO', 130, 24, g.AMB, g.INK, 16), 2.05, 2.66, 1.9, .32)
    for y, width in FRAMES:
        back.wally(Image.new('RGBA', (220, 125), g.INK), y - .06, 1.24, width + .12, 1.32)
        back.wally(Image.new('RGBA', (220, 125), g.WOOD), y, 1.3, width, 1.2)
    back.box(1.05, 1.7, 0, 4.85, 1.35, STAGE_HEIGHT, '#d9822b', top='#e79a4a')
    g.rug(back, 1.05, 4.15, 4.85, 1.3, '#3d6b8f')
    for text, y in (('PALCO · PREPARADO', 3.12), ('SUA PASTA', 5.52)):
        back.quad(g.sign(text, 190, 24, g.INK, g.AMB, 15), (g.P(1.1, y), g.P(4.7, y), g.P(1.1, y + .4)))
    tripod(front, 5.65, 3.85)
    return back, front


def studio():
    back, front = studio_parts()
    scene, panel, frame = export('estudio', dict(fundo=back, frente=front)), (440, 150), (220, 125)
    spots = {key: scene['point'](x, y, STAGE_HEIGHT if key[0] == 's' else 0) for key, (x, y) in STUDIO.items()}
    return dict(**scene['size'], layers=scene['layers'], pace=1.5, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.1), panel)),
                frame=dict(width=frame[0], height=frame[1]), frames=[scene['plane']((0, y + width, 2.5), (0, y, 2.5), (0, y + width, 1.3), frame) for y, width in FRAMES], visitor=spots['f0'], places=spots)


# Arquivo de fotos: a pasta no meio, a mesa de comparação ao fundo e, junto da porta, o tapete de quem o .gitignore deixa de fora.
ARCHIVE = dict(f0=(2.3, 3.55), f1=(3.95, 3.55), f2=(5.6, 3.55), d0=(2.0, 1.75), g1=(5.8, 5.3), g2=(4.4, 5.3), door=(.25, 5.0), exit=(.25, 5.0))
SHELVES = ((2.42, 1.93), (.3, 1.93), (2.42, 1.12), (.3, 1.12))  # y e altura; os commits entram da esquerda para a direita, de cima para baixo
SHELF = (2, .72)
SHEET = dict(x=2.95, y=1.95, z=.98, width=2.8, height=.86)


def archive_parts():
    back = g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('ARQUIVO DE FOTOS', 200, 24, g.AMB, g.INK, 17), 1.35, 2.68, 3.3, .32)
    back.wallx(screen(), .8, 1.1, 4.4, 1.5)
    back.wally(g.sign('HISTÓRICO', 130, 24, g.AMB, g.INK, 16), 1.45, 2.72, 1.9, .3)
    for y, z in SHELVES:
        back.wally(Image.new('RGBA', (240, 86), g.INK), y - .05, z - .05, SHELF[0] + .1, SHELF[1] + .1)
        back.wally(Image.new('RGBA', (240, 86), g.WOOD), y, z, *SHELF)
    door = Image.new('RGBA', (110, 300), g.INK)
    d = ImageDraw.Draw(door)
    d.rectangle((9, 10, 100, 290), fill='#8d99a6')
    d.rectangle((20, 24, 89, 130), fill='#b9c2ca')
    d.rectangle((82, 150, 90, 178), fill=g.AMB)
    back.wally(door, 4.7, 0, 1.1, 2.2)
    g.rug(back, 1.45, 2.95, 4.5, 1.15, '#3d6b8f')
    g.rug(back, 3.45, 4.55, 2.5, 1.0, '#8a8178')
    for text, x, y, width in (('SUA PASTA', 2.7, 4.12, 3.2), ('.gitignore', 3.5, 5.57, 2.4)):
        back.quad(g.sign(text, int(width * 55), 24, g.INK, g.AMB, 15), (g.P(x, y), g.P(x + width, y), g.P(x, y + .4)))
    back.desk(2.85, 1.4, 3, .8, pc=False)
    s = SHEET
    back.box(s['x'] - .06, s['y'] - .1, s['z'] - .02, s['width'] + .12, .1, s['height'] + .06, g.INK)
    back.quad(Image.new('RGBA', (280, 86), '#fffdf8'), (g.P(s['x'], s['y'], s['z'] + s['height']), g.P(s['x'] + s['width'], s['y'], s['z'] + s['height']), g.P(s['x'], s['y'], s['z'])))
    return back


def archive():
    scene, panel, frame, sheet = export('arquivo', dict(fundo=archive_parts())), (440, 150), (200, 72), (280, 86)
    spots, s = {key: scene['point'](x, y, 0) for key, (x, y) in ARCHIVE.items()}, SHEET
    return dict(**scene['size'], layers=scene['layers'], pace=1.5, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.1), panel)),
                frame=dict(width=frame[0], height=frame[1]), frames=[scene['plane']((0, y + SHELF[0], z + SHELF[1]), (0, y, z + SHELF[1]), (0, y + SHELF[0], z), frame) for y, z in SHELVES],
                sheet=dict(width=sheet[0], height=sheet[1], matrix=scene['plane']((s['x'], s['y'], s['z'] + s['height']), (s['x'] + s['width'], s['y'], s['z'] + s['height']), (s['x'], s['y'], s['z']), sheet)), visitor=spots['f0'], places=spots)


# Correio: a agência do GitHub no centro e um computador de cada lado. Cada commit é um pacote.
POST = dict(desk=(3.0, 5.3), counter=(1.7, 3.9), shelf=(2.55, 4.95), home=(5.3, 3.0), window=(3.9, 1.7))
PARCEL = .42  # largura e profundidade do pacote
PILES = dict(computer=[(.38, y, z) for z in (.97, 1.31) for y in (4.32, 4.78, 5.24)], friend=[(x, .38, z) for z in (.97, 1.31) for x in (4.32, 4.78, 5.24)],
             github=[(1.62, 1.62, .97), (2.16, 1.62, .97), (1.62, 2.16, .97), (2.16, 2.16, .97), (1.89, 1.62, 1.31), (1.89, 2.16, 1.31)])


def post_parts():
    """A sala sem pacotes nem quem os leva; o balcão fica em outra camada, na frente da atendente."""
    back, clerk = g.M(), g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('CORREIO', 150, 24, g.AMB, g.INK, 17), 1.85, 2.68, 2.3, .32)
    back.wallx(screen(), .8, 1.1, 4.4, 1.5)
    back.wally(g.window(), 1.3, .95, 1.2, 1.6)
    g.rug(back, 1.2, 3.5, 2.6, 2.3, '#3d6b8f')
    g.rug(back, 3.9, 1.2, 1.9, 2.6, '#4f9a3a')
    back.wally(g.sign('origin/main', 110, 24, g.INK, g.AMB, 16), 3.95, 2.2, 1.7, .34)
    back.box(0, 4.1, 1.62, .55, 1.4, .08, g.WOOD)
    back.box(.2, 3.5, 0, .85, 2.25, .97, g.WHITE, top=g.WOOD)
    back.monitor(.32, 3.62, .97)
    back.box(3.5, .2, 0, 2.25, .85, .97, g.WHITE, top=g.WOOD)
    back.monitor(3.56, .4, .97, '#4f9a3a')
    back.quad(g.sign('VOCÊ', 124, 22, g.INK, g.AMB, 14), (g.P(1.05, 5.7, .88), g.P(1.05, 3.55, .88), g.P(1.05, 5.7, .5)))
    back.quad(g.sign('COLEGA', 124, 22, g.INK, g.AMB, 14), (g.P(3.55, 1.05, .88), g.P(5.7, 1.05, .88), g.P(3.55, 1.05, .5)))
    clerk.person('gilberto', .95, .95, h=132)
    clerk.box(1.4, 1.4, 0, 1.4, 1.4, .97, g.WHITE, top=g.WOOD)
    clerk.quad(g.sign('GITHUB', 80, 22, g.INK, g.AMB, 16), (g.P(1.45, 2.8, .88), g.P(2.75, 2.8, .88), g.P(1.45, 2.8, .5)))
    clerk.quad(g.sign('GITHUB', 80, 22, g.INK, g.AMB, 16), (g.P(2.8, 2.75, .88), g.P(2.8, 1.45, .88), g.P(2.8, 2.75, .5)))
    return back, clerk


def parcel(scene, label, x, y, z, a=PARCEL, b=PARCEL, height=.34, side=False):
    """Contornos de um pacote e o lugar do texto: na frente ou, com side, na lateral voltada para a direita."""
    right, front, top = x + a, y + b, z + height
    faces = dict(front=[(x, front, z), (right, front, z), (right, front, top), (x, front, top)], side=[(right, y, z), (right, front, z), (right, front, top), (right, y, top)], top=[(x, y, top), (right, y, top), (right, front, top), (x, front, top)])
    corners = ((right, front - .03, top - .04), (right, y + .03, top - .04), (right, front - .03, z + .04)) if side else ((x + .1, front, top - .08), (right - .1, front, top - .08), (x + .1, front, z + .1))
    return dict(**{face: [scene['point'](*p) for p in points] for face, points in faces.items()}, label=scene['plane'](*corners, label))


def post():
    back, clerk = post_parts()
    scene, panel, label, count = export('correio', dict(fundo=back, atendente=clerk)), (440, 150), (60, 30), (124, 30)
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in POST.items()}

    counts = dict(computer=((1.05, 5.7, .44), (1.05, 3.55, .44), (1.05, 5.7, .08)), friend=((3.55, 1.05, .44), (5.7, 1.05, .44), (3.55, 1.05, .08)),
                  github=((1.45, 2.8, .44), (2.75, 2.8, .44), (1.45, 2.8, .08)))
    return dict(**scene['size'], layers=scene['layers'], panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.1), panel)),
                label=dict(width=label[0], height=label[1]), count=dict(width=count[0], height=count[1]), counts={key: scene['plane'](*points, count) for key, points in counts.items()},
                piles={key: [parcel(scene, label, *spot) for spot in places] for key, places in PILES.items()}, shelf=parcel(scene, label, .06, 4.6, 1.7), visitor=spots['desk'], places=spots)


# Duas bancadas: uma por branch. Cada mudança é uma peça com lugar certo; no conflito, duas disputam o último encaixe.
BENCHES = dict(main=(4.0, 5.6), dicas=(5.6, 4.0), home=(3.35, 2.45), deliver=(2.45, 3.35))
SLOT = dict(start=2.42, step=.82, width=.72, depth=.6, inset=.38, z=.97, height=.42)


def slot(k):
    return SLOT['start'] + k * SLOT['step']


def benches_parts():
    """As bancadas vazias, com os quatro encaixes marcados: a página desenha as peças e o aviso de onde a pessoa está."""
    back = g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('DUAS BANCADAS', 180, 24, g.AMB, g.INK, 17), 1.6, 2.68, 2.8, .32)
    back.wallx(screen(), .8, 1.2, 4.4, 1.4)
    back.wally(g.window(), 1.0, .95, 1.2, 1.6)
    back.wally(g.window(), 3.6, 1.4, 1.2, 1.15)
    g.rug(back, 1.5, 3.9, 2.6, 1.95, '#c98500')
    g.rug(back, 3.9, 1.5, 1.95, 2.6, '#4f9a3a')
    length, inset, depth = 3.4, SLOT['inset'], SLOT['depth']
    back.box(.2, 2.35, 0, .95, length, .97, g.WHITE, top=g.WOOD)
    back.box(2.35, .2, 0, length, .95, .97, g.WHITE, top=g.WOOD)
    spot = Image.new('RGBA', (60, 60), '#8a5a2b')
    for k in range(4):
        a, w = slot(k), SLOT['width']
        back.quad(spot, (g.P(inset, a, .975), g.P(inset + depth, a, .975), g.P(inset, a + w, .975)))
        back.quad(spot, (g.P(a, inset, .975), g.P(a + w, inset, .975), g.P(a, inset + depth, .975)))
    back.quad(g.sign('main', 190, 22, g.INK, g.AMB, 17), (g.P(1.15, 5.7, .88), g.P(1.15, 2.4, .88), g.P(1.15, 5.7, .5)))
    back.quad(g.sign('dicas', 190, 22, g.INK, g.AMB, 17), (g.P(2.4, 1.15, .88), g.P(5.7, 1.15, .88), g.P(2.4, 1.15, .5)))
    return back


def benches():
    scene, panel, label, note = export('bancadas', dict(fundo=benches_parts())), (440, 140), (80, 46), (190, 30)
    s = SLOT
    slots = dict(main=[parcel(scene, label, s['inset'], slot(k), s['z'], s['depth'], s['width'], s['height'], True) for k in range(4)],
                 dicas=[parcel(scene, label, slot(k), s['inset'], s['z'], s['width'], s['depth'], s['height']) for k in range(4)])
    notes = dict(main=((1.15, 5.7, .44), (1.15, 2.4, .44), (1.15, 5.7, .08)), dicas=((2.4, 1.15, .44), (5.7, 1.15, .44), (2.4, 1.15, .08)))
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in BENCHES.items()}
    return dict(**scene['size'], layers=scene['layers'], pace=1.3, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.2), panel)),
                label=dict(width=label[0], height=label[1]), note=dict(width=note[0], height=note[1]), notes={key: scene['plane'](*points, note) for key, points in notes.items()},
                slots=slots, rival=parcel(scene, label, s['inset'], slot(3), s['z'] + s['height'], s['depth'], s['width'], s['height'], True), visitor=spots['main'], places=spots)



# Sala de revisão: a tarefa desce pelas colunas do quadro, a proposta espera na mesa e, depois do merge, vai para a prateleira da main.
REVIEW = dict(desk=(4.6, 5.2), table=(3.7, 3.3), wall=(2.6, 1.75), home=(5.8, 2.9), review=(1.9, 4.75))
STAGES = ('Aberta', 'Em revisão', 'Aprovada', 'Na main')
ROW = dict(left=5.25, right=1.0, top=2.22, step=.37, height=.33)
TABLE = dict(x=1.2, y=2.7, width=1.3, depth=1.3, height=.8)
SHELF_MAIN = dict(x=2.5, step=.92, y=.36, z=.97, width=.8, depth=.6, height=.42)


def review_parts():
    """O quadro com as quatro situações, a mesa vazia e a prateleira da main: a página destaca a situação e desenha as peças."""
    back = g.M()
    g.shell(back, 0, 0)
    back.wallx(g.sign('SALA DE REVISÃO', 200, 24, g.AMB, g.INK, 17), 1.5, 2.68, 3.0, .32)
    back.wallx(screen(), .8, 1.2, 4.4, 1.4)
    length = ROW['left'] - ROW['right']
    back.wally(g.sign('', 420, 190, g.INK), ROW['right'] - .08, ROW['top'] - 3 * ROW['step'] - ROW['height'] - .07, length + .16, 1.98)
    back.wally(g.sign('TAREFAS', 400, 34, g.AMB, g.INK, 24), ROW['right'], ROW['top'] + .06, length, .36)
    for k, text in enumerate(STAGES):
        back.wally(g.sign(text, 400, 32, '#fffdf8', '#6b6257', 24), ROW['right'], ROW['top'] - k * ROW['step'] - ROW['height'], length, ROW['height'])
    g.rug(back, 3.7, 4.3, 2.1, 1.6, '#a9562f')
    back.box(2.35, .2, 0, 3.4, .95, .97, g.WHITE, top=g.WOOD)
    back.quad(g.sign('main', 92, 22, g.INK, g.AMB, 17), (g.P(2.4, 1.15, .88), g.P(4.0, 1.15, .88), g.P(2.4, 1.15, .5)))
    t = TABLE
    back.box(t['x'], t['y'], 0, t['width'], t['depth'], t['height'], g.WHITE, top=g.WOOD)
    return back


def review():
    scene, panel, label, row = export('revisao', dict(fundo=review_parts())), (440, 140), (92, 46), (400, 32)
    s, t = SHELF_MAIN, TABLE
    rows = [scene['plane']((.01, ROW['left'], z), (.01, ROW['right'], z), (.01, ROW['left'], z - ROW['height']), row) for z in (ROW['top'] - k * ROW['step'] for k in range(4))]
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in REVIEW.items()}
    return dict(**scene['size'], layers=scene['layers'], pace=1.3, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.2), panel)),
                label=dict(width=label[0], height=label[1]), row=dict(width=row[0], height=row[1]), rows=rows,
                slots=[parcel(scene, label, s['x'] + k * s['step'], s['y'], s['z'], s['width'], s['depth'], s['height']) for k in range(3)],
                proposal=parcel(scene, label, t['x'] + .2, t['y'] + .3, t['height'], .9, .7, .34), visitor=spots['desk'], places=spots)


# Biblioteca das aulas de FastAPI: a atendente é a API, o balcão separa quem pede de quem responde e a estante guarda os dados.
LIBRARY = dict(home=(5.65, 4.55), counter=(3.95, 4.35), desk=(1.85, 3.95), shelf=(1.3, 2.35), door=(.75, 5.45), exit=(.75, 5.45))
BOOKCASE = dict(y=.7, width=3.4, depth=.55, shelves=(.12, .76, 1.4), height=2.05)
COUNTER = dict(x=2.55, y=1.5, width=.7, length=3.5, height=.97)


def books(m, y, z, count, seed):
    """Uma fileira de livros de pé, com larguras e cores variadas."""
    colors, end = ('#c9574a', '#2f7fd0', '#e0a92e', '#4f9a3a', '#8a5bb0', '#d9822b', '#efe3cb'), y + count
    k = seed
    while y < end - .12:
        width = (.13, .17, .11, .15)[k % 4]
        m.box(.3, y, z, .2, width, (.44, .5, .38)[k % 3], colors[k % 7])
        y, k = y + width + .015, k + 3


def library_parts():
    """Sala sem pessoas; o balcão é uma camada própria, na frente da atendente e atrás do visitante."""
    back, desk, b, c = g.M(), g.M(), BOOKCASE, COUNTER
    g.shell(back, 0, 0)
    back.wallx(g.sign('BIBLIOTECA DO NARA', 230, 24, g.AMB, g.INK, 17), 1.35, 2.68, 3.3, .32)
    back.wallx(screen(), .8, 1.1, 4.4, 1.5)
    back.box(0, b['y'], 0, .3, b['width'], b['height'], '#8a5a2c')
    for row, z in enumerate(b['shelves']):
        back.box(.3, b['y'], z - .08, b['depth'] - .3, b['width'], .08, g.WOOD)
        books(back, b['y'] + .06, z, b['width'] - .1, row * 2)
    g.rug(back, 3.6, 2.6, 2.2, 3.2, '#3d6b8f')
    back.plant(5.5, .55)
    desk.box(c['x'], c['y'], 0, c['width'], c['length'], c['height'], g.WHITE, top=g.WOOD)
    desk.monitor(c['x'] + .12, c['y'] + .2, c['height'])
    return back, desk


def library():
    back, desk = library_parts()
    scene, panel, plate, door = export('biblioteca', dict(fundo=back, balcao=desk)), (440, 150), (190, 76), (110, 40)
    side, c = COUNTER['x'] + COUNTER['width'], COUNTER
    spots = {key: scene['point'](x, y, 0) for key, (x, y) in LIBRARY.items()}
    return dict(**scene['size'], layers=scene['layers'], pace=1.2, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((.8, 0, 2.6), (5.2, 0, 2.6), (.8, 0, 1.1), panel)),
                plate=dict(width=plate[0], height=plate[1], matrix=scene['plane']((side, c['y'] + 2.0, .84), (side, c['y'] + .15, .84), (side, c['y'] + 2.0, .16), plate)),
                sign=dict(width=door[0], height=door[1], matrix=scene['plane']((0, 5.7, 2.35), (0, 4.35, 2.35), (0, 5.7, 1.88), door)), visitor=spots['home'], places=spots)


# Estantes da biblioteca (aula 2 de FastAPI): três livros de frente, com número próprio, e a atendente diante de cada um.
STACKS = dict(home=(5.6, 5.1), counter=(4.4, 5.4), desk=(4.2, 3.25), door=(5.8, 5.8), exit=(5.8, 5.8), **{f'b{k + 1}': (2.2 + k * 1.65, 3) for k in range(3)})
COVER = dict(first=.3, step=1.72, width=1.6, depth=.2, height=1.2, y=.5, z=1.2)
# Recebimento de livros (aula 3): a estante é mais larga e tem um quarto lugar, vazio até o cadastro (b4).
RECEIVING = dict(home=(5.6, 5.1), counter=(4.4, 5.4), desk=(4.2, 3.25), door=(5.8, 5.8), exit=(5.8, 5.8), b4=(5.6, 2.2))
WIDER = dict(COVER, first=.2, step=1.42, width=1.34)


def shelves_parts(title='ESTANTES', start=.15, length=5.35, donations=False):
    """Sala sem livros numerados nem pessoas; o balcão fica na frente da atendente e atrás do visitante."""
    back, desk = g.M(), g.M()
    g.shell(back, 0, 0)
    g.rug(back, .7, 5, 4.6, .85, '#3d6b8f')
    back.wallx(g.sign(title, 150, 24, g.AMB, g.INK, 17), 1.75, 2.72, 2.1, .32)
    back.wally(screen(), .3, 1.1, 4.4, 1.5)
    back.box(start, 0, 0, length, .2, 2.5, '#8a5a2c')
    for z in (.1, 1.12):
        back.box(start, .2, z - .08, length, .6, .08, g.WOOD)
    colors, x, k = ('#c9574a', '#2f7fd0', '#e0a92e', '#4f9a3a', '#8a5bb0', '#d9822b', '#efe3cb'), start + .1, 0
    while x < start + length - .2:
        width = (.13, .17, .11, .15)[k % 4]
        back.box(x, .35, .1, width, .3, (.6, .68, .52)[k % 3], colors[k % 7])
        x, k = x + width + .015, k + 3
    if donations:
        for k, color in enumerate(('#c9574a', '#2f7fd0', '#e0a92e', '#8a5bb0')):
            back.box(1.72 + k * .2, 1.85, .05, .16, .42, .72, color)
        back.box(2.54, 1.8, 0, .08, .56, .5, '#c79a5b')
        back.box(1.62, 2.34, 0, 1, .08, .5, '#c79a5b')
    back.plant(.5, 3.2)
    desk.box(.5, 4.1, 0, 3.9, .6, .85, g.WHITE, top=g.WOOD)
    desk.monitor(3.2, 4.2, .85)
    return back, desk


def shelves(name='estantes', parts=(), stands=STACKS, shelf=COVER, count=3):
    """books traz, para cada livro, os contornos do volume, a capa e a plaquinha com o número na prateleira."""
    back, desk = shelves_parts(*parts)
    scene, panel, plate, cover, tag = export(name, dict(fundo=back, balcao=desk)), (440, 150), (230, 70), (round(shelf['width'] * 100), 120), (90, 26)
    spots = {spot: scene['point'](x, y, 0) for spot, (x, y) in stands.items()}
    w, d, h, y, z = (shelf[k] for k in ('width', 'depth', 'height', 'y', 'z'))
    outline = lambda *points: [scene['point'](*p) for p in points]
    books = []
    for k in range(count):
        x = shelf['first'] + k * shelf['step']
        books.append(dict(
            front=outline((x, y + d, z), (x + w, y + d, z), (x + w, y + d, z + h), (x, y + d, z + h)),
            side=outline((x + w, y, z), (x + w, y + d, z), (x + w, y + d, z + h), (x + w, y, z + h)),
            top=outline((x, y, z + h), (x + w, y, z + h), (x + w, y + d, z + h), (x, y + d, z + h)),
            cover=scene['plane']((x, y + d, z + h), (x + w, y + d, z + h), (x, y + d, z), cover),
            tag=scene['plane']((x + w / 2 - .45, .8, 1.12), (x + w / 2 + .45, .8, 1.12), (x + w / 2 - .45, .8, .86), tag)))
    return dict(**scene['size'], layers=scene['layers'], pace=1.2, panel=dict(width=panel[0], height=panel[1], matrix=scene['plane']((0, 4.7, 2.6), (0, .3, 2.6), (0, 4.7, 1.1), panel)),
                plate=dict(width=plate[0], height=plate[1], matrix=scene['plane']((.6, 4.7, .76), (2.75, 4.7, .76), (.6, 4.7, .12), plate)),
                visitor=spots['home'], places=spots, cover=dict(width=cover[0], height=cover[1]), tag=dict(width=tag[0], height=tag[1]), books=books)


def menu(*items):
    im = Image.new('RGBA', (480, 330), g.INK)
    d = ImageDraw.Draw(im)
    d.rectangle((12, 12, 467, 317), fill='#2b3a2e')
    for k, (name, price) in enumerate(items):
        d.text((36, 95 + k * 140), name, font=g.F(58), fill=g.WHITE, anchor='lm')
        d.text((444, 95 + k * 140), price, font=g.F(58), fill='#ffd36b', anchor='rm')
    return im


def export(name, parts):
    """Grava as camadas em 2x e devolve as conversões do desenho para a página."""
    left, top, right, bottom = next(iter(parts.values())).im.getbbox()
    width, height = (right - left) * 2, (bottom - top) * 2
    layers = {}
    for part, m in parts.items():
        m.im.crop((left, top, right, bottom)).resize((width, height), Image.LANCZOS).save(OUT / f'{name}-{part}.webp', quality=88, method=6)
        layers[part] = f'/scenarios/logic/{name}-{part}.webp'

    def spot(position):
        x, y = g.P(*position)
        return (x - left) * 2, (y - top) * 2

    def plane(origin, along, down, size):
        """Matriz SVG que apoia um retângulo de medidas size sobre uma superfície da sala."""
        a, b, c = spot(origin), spot(along), spot(down)
        return [round(v, 4) for v in ((b[0] - a[0]) / size[0], (b[1] - a[1]) / size[0], (c[0] - a[0]) / size[1], (c[1] - a[1]) / size[1], *a)]

    def point(*position):
        x, y = spot(position)
        return dict(x=round(x / width * 100, 2), y=round(y / height * 100, 2))
    return dict(size=dict(width=width, height=height), layers=layers, plane=plane, point=point)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    target = ROOT / 'frontend/app/logic-scenes.mjs'
    target.write_text('/** Gerado por scripts/generate-logic-scenes.py. Não editar à mão. */\nexport const logicScenes = '
                      + json.dumps({'reception': reception(), 'lockers': lockers(), 'cafeteria': cafeteria(), 'turnstile': turnstile(), 'printer': printer(), 'storeroom': storeroom(), 'workshop': workshop(), 'factory': factory(), 'studio': studio(), 'archive': archive(), 'post': post(), 'benches': benches(), 'review': review(), 'library': library(), 'shelves': shelves(), 'receiving': shelves('recebimento', ('RECEBIMENTO', .05, 5.9, True), RECEIVING, WIDER, 4)}, indent=2, ensure_ascii=False) + ';\n')
