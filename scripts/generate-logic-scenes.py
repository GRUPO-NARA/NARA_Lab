#!/usr/bin/env python3
"""Gera a arte das aulas de Lógica com o mesmo desenho do mapa do projeto final.

Uso: python3 scripts/generate-logic-scenes.py
Cada sala tem três camadas do mesmo tamanho: fundo, atendente e visitante. Os textos que mudam (painéis e
armários) ficam entre o fundo e as pessoas e são escritos pela página.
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
                      + json.dumps({'reception': reception(), 'lockers': lockers(), 'cafeteria': cafeteria()}, indent=2, ensure_ascii=False) + ';\n')
