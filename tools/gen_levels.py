#!/usr/bin/env python3
"""Genera los niveles 6-15 (y los agrega a levels.js). Uso: python3 tools/gen_levels.py
Cada piso se arma con salas/pasillos y se valida que todo sea alcanzable (incluyendo escaleras)."""
import json, random, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); LV = os.path.join(HERE, '..', 'levels.js')

from lvlkit import Fl, hall, offices, validate

LEVELS_NEW = []
def add(name, sub, brief, pal, par, floors, **kw):
    validate(name, floors); d = dict(name=name, sub=sub, brief=brief, pal=pal, par=par, **kw)
    if len(floors) == 1: d['map'] = floors[0].rows()
    else: d['floors'] = [f.rows() for f in floors]
    LEVELS_NEW.append(d)
def pal(f1, f2, wall, accent, void, root): return dict(f1=f1, f2=f2, wall=wall, accent=accent, void=void, root=root)

# ---- NIVEL 6: EL EDIFICIO (2 pisos, puertas, machete) ----
a = Fl(30, 14, 6)
a.room(1, 1, 6, 4); a.room(8, 1, 17, 4); a.room(19, 1, 28, 4); a.put(7, 2, 'd'); a.put(18, 2, 'd')
a.room(8, 5, 17, 5); a.put(3, 5, 'd'); a.put(22, 5, 'd'); a.room(1, 6, 28, 8)
a.put(4, 9, 'd'); a.room(11, 9, 20, 9); a.put(25, 9, 'd'); a.room(1, 10, 9, 12); a.room(11, 10, 20, 12); a.room(22, 10, 28, 12)
a.many([(13, 4), (14, 4), (23, 4), (24, 4), (12, 7), (13, 7)], 'c')
a.put(2, 2, 'P'); a.put(3, 3, 'h'); a.put(5, 11, '^')
a.many([(12, 2), (4, 7), (25, 11)], 'E'); a.many([(23, 2), (21, 7)], 'G'); a.put(15, 11, 'K')
b = Fl(30, 10, 7)
b.room(1, 1, 8, 4); b.room(10, 1, 28, 4); b.put(9, 3, 'd'); b.put(4, 5, 'd'); b.put(27, 5, 'd'); b.room(1, 6, 28, 8)
b.many([(17, 3), (18, 3), (17, 4), (18, 4)], 'c'); b.put(1, 1, 'v'); b.put(4, 3, 'i'); b.put(3, 8, 'p')
b.put(14, 2, 'E'); b.put(25, 2, 'G'); b.put(6, 7, 'K'); b.put(20, 7, 'H')
add('EL EDIFICIO', 'NIVEL 6', 'Choco: "Se acabó esperar: ahora los seguimos nosotros. Entraron a un edificio de dos pisos. Buscá la escalera, agarrá el machete y abrí las puertas pasando por encima."',
    pal('#241c33', '#2d2340', '#110c1a', '#c08bff', '#06040a', 2), 150, [a, b], stage=0)

# ---- NIVEL 7: EL ALMACÉN (barriles + rifle con láser) ----
a = Fl(36, 15, 7)
a.room(1, 1, 8, 4); a.room(10, 1, 24, 4); a.room(26, 1, 34, 4); a.put(9, 3, 'd'); a.put(25, 2, 'd')
a.room(10, 5, 24, 5); a.put(4, 5, 'd'); a.put(30, 5, 'd'); a.room(1, 6, 34, 8)
a.put(4, 9, 'd'); a.room(10, 9, 24, 9); a.put(30, 9, 'd'); a.room(1, 10, 8, 13); a.room(10, 10, 24, 13); a.room(26, 10, 34, 13)
a.put(9, 12, 'd'); a.put(25, 12, 'd')
a.many([(14, 2), (15, 2), (14, 4), (15, 4), (22, 8), (17, 10), (18, 10)], 'o'); a.many([(10, 6), (12, 6), (14, 6), (16, 6)], 'c')
a.put(2, 2, 'P'); a.put(4, 3, 'r'); a.put(4, 12, 'k'); a.put(34, 12, '^')
a.put(5, 7, 'E'); a.put(15, 7, 'G'); a.put(29, 7, 'S'); a.put(31, 2, 'R'); a.put(15, 12, 'G'); a.put(30, 12, 'R'); a.put(30, 11, 'K')
b = offices(36, 207, 3); b.put(2, 2, 'v'); b.put(15, 2, 'm'); b.put(16, 11, 'g'); b.many([(8, 7), (26, 7)], 'o')
for c, n in (('R', 1), ('G', 1), ('S', 1), ('H', 1), ('C', 1)): b.scatter(c, n)
add('EL ALMACÉN', 'NIVEL 7', 'Rocky: "Siguiendo la pista llegamos a un almacén de gas. Los barriles rojos EXPLOTAN: dispará o pegales cuando haya pitbulls cerca. Y hay francotiradores con láser: no te quedes en la línea."',
    pal('#2b1f1a', '#352620', '#140c08', '#ff6b1a', '#080403', -3), 190, [a, b], stage=0)

# ---- NIVEL 8: LA TERMINAL (2 pisos, granadas, perros rabiosos) ----
a = Fl(34, 14, 8); a.room(1, 1, 32, 12)
for x in (8, 16, 24):
    a.many([(x, 4), (x, 5), (x, 8), (x, 9)], '#')
a.many([(4, 6), (5, 6), (12, 6), (13, 6), (20, 6), (21, 6), (28, 6), (29, 6)], 'c')
a.put(2, 6, 'P'); a.put(2, 2, 'g'); a.put(2, 10, 'p'); a.put(16, 6, 'g'); a.put(31, 2, '^')
a.many([(10, 3), (18, 10)], 'C'); a.many([(14, 2), (22, 11)], 'G'); a.put(26, 6, 'E'); a.put(30, 10, 'S'); a.put(6, 10, 'K')
b = Fl(34, 14, 9); b.room(1, 1, 32, 3); b.room(1, 10, 32, 12); b.room(1, 4, 3, 9); b.room(30, 4, 32, 9); b.room(8, 5, 25, 8)
b.put(16, 4, 'd'); b.put(16, 9, 'd'); b.put(32, 1, 'v'); b.put(16, 6, 'm'); b.many([(10, 5), (23, 8)], 'o')
b.many([(10, 2), (24, 11)], 'C'); b.put(20, 2, 'G'); b.put(31, 6, 'S'); b.put(10, 11, 'E'); b.many([(12, 6), (22, 6)], 'G')
add('LA TERMINAL', 'NIVEL 8', 'Fideo: "Mueven la mercadería por la terminal. Hay perros RABIOSOS que corren y muerden, y vas a encontrar GRANADAS: clic para lanzarlas al cursor. Cuidado, también te matan a vos."',
    pal('#17282a', '#1d3235', '#0a1213', '#2dffb0', '#030808', 5), 170, [a, b], stage=0)

# ---- NIVEL 9: EL RASCACIELOS (3 pisos) ----
f0 = hall(30, 14, 9, div=(14,), crates=8); f0.put(2, 6, 'P'); f0.put(27, 2, '^'); f0.put(3, 2, 'k'); f0.put(10, 11, 'p')
for c, n in (('E', 1), ('G', 1), ('K', 1), ('R', 1)): f0.scatter(c, n)
f1 = offices(30, 19, 3); f1.put(2, 2, 'v'); f1.put(27, 11, '^'); f1.put(15, 2, 's'); f1.put(12, 11, 'g'); f1.many([(6, 7), (22, 7)], 'o')
for c, n in (('S', 1), ('M', 1), ('E', 1), ('G', 1), ('C', 1)): f1.scatter(c, n)
f2 = hall(30, 14, 29, pillars=4, crates=8, barrels=3); f2.put(2, 12, 'v'); f2.put(4, 11, 'm')
for c, n in (('R', 1), ('G', 1), ('S', 1), ('B', 1)): f2.scatter(c, n)
add('EL RASCACIELOS', 'NIVEL 9', 'Choco: "Tres pisos de oficinas. Nosotros los seguimos desde afuera, vos limpiás por dentro. Subí por las escaleras y juntá de todo: arriba hay un capo con mucha vida."',
    pal('#1a2038', '#212a48', '#0b0e1a', '#5f8bff', '#04050a', -1), 230, [f0, f1, f2], stage=0)

# ---- NIVEL 10: EL ÁTICO (3 pisos, JEFE: SR. PITBULL) ----
f0 = hall(30, 12, 10, pillars=4, crates=4); f0.put(2, 5, 'P'); f0.put(27, 5, '^'); f0.put(3, 2, 'b'); f0.put(3, 9, 'p')
for c, n in (('E', 2), ('G', 2), ('K', 1), ('S', 1)): f0.scatter(c, n)
f1 = hall(30, 14, 11, div=(14,), crates=6, barrels=4); f1.put(2, 2, 'v'); f1.put(27, 11, '^'); f1.put(3, 11, 'g'); f1.put(12, 2, 'm'); f1.put(25, 2, 's')
for c, n in (('R', 1), ('M', 1), ('G', 1), ('S', 1), ('H', 1), ('C', 1)): f1.scatter(c, n)
f2 = Fl(34, 16, 12); f2.room(1, 1, 32, 14)
f2.many([(12, 4), (12, 11), (21, 4), (21, 11), (16, 7), (16, 8)], '#'); f2.many([(7, 6), (7, 7), (7, 8), (7, 9)], 'c'); f2.many([(10, 2), (10, 13), (23, 2), (23, 13)], 'o')
f2.put(2, 13, 'v'); f2.put(4, 12, 's'); f2.put(4, 14, 'r'); f2.put(6, 13, 'g'); f2.put(6, 11, 'm'); f2.many([(29, 2), (29, 13), (18, 2)], 'y'); f2.put(28, 7, 'Z')
add('EL ÁTICO', 'NIVEL 10', 'Todos: "Esta es la guarida del SR. PITBULL, el que manda en toda la zona. Subí hasta el ático y juntá armas en el camino. Ahí arriba lo encontramos."',
    pal('#2d1620', '#381b28', '#12060b', '#ffd34a', '#060203', -4), 260, [f0, f1, f2], stage=0, boss=True, endTitle='ESTADIO 1 COMPLETO')

# ---- ESTADIO 2: LOS DÓBERMAN ----
a = Fl(40, 16, 11); a.room(1, 1, 38, 14)
for x0, x1 in ((6, 14), (17, 24), (27, 33)):
    for x in range(x0, x1 + 1): a.put(x, 4, 'c'); a.put(x, 11, 'c')
for x0, x1 in ((10, 14), (25, 29)):
    for x in range(x0, x1 + 1): a.put(x, 7, 'c'); a.put(x, 8, 'c')
a.wallv(35, 1, 14); a.put(35, 7, 'd'); a.many([(16, 6), (25, 9), (20, 2), (20, 13)], 'o')
a.put(2, 2, 'P'); a.put(2, 13, '^'); a.put(3, 3, 'p'); a.put(4, 13, 'k'); a.put(37, 7, 'm'); a.put(37, 3, 'S'); a.put(37, 12, 'S')
for c, n in (('G', 3), ('E', 2), ('K', 1), ('R', 2), ('C', 2)): a.scatter(c, n)
b = hall(40, 14, 211, div=(13, 26), pillars=3, crates=5, barrels=4); b.put(2, 2, 'v'); b.put(5, 10, 'r'); b.put(20, 3, 's')
for c, n in (('R', 2), ('M', 1), ('S', 1), ('G', 2), ('C', 1)): b.scatter(c, n)
add('EL PUERTO', 'ESTADIO 2 · NIVEL 1', 'Choco: "Según el Sr. Pitbull, los Dóberman operan desde el puerto. Son más rápidos y más duros que los pitbulls, y andan de azul. Entremos."',
    pal('#162338', '#1b2b46', '#0a111c', '#2f6bff', '#03060b', 0), 220, [a, b], stage=1, breed='doberman')

f0 = hall(36, 14, 12, div=(17,), crates=6, pillars=2, barrels=2); f0.put(2, 6, 'P'); f0.put(33, 2, '^'); f0.put(3, 2, 'p'); f0.put(3, 11, 'k'); f0.put(20, 6, 'b')
for c, n in (('G', 2), ('E', 1), ('K', 1), ('R', 1)): f0.scatter(c, n)
f1 = offices(36, 22, 4); f1.put(2, 2, 'v'); f1.put(33, 11, '^'); f1.put(12, 2, 'm'); f1.put(20, 11, 'g'); f1.many([(6, 7), (18, 7), (30, 7)], 'o')
for c, n in (('S', 1), ('M', 1), ('H', 1), ('G', 2), ('C', 1), ('R', 1)): f1.scatter(c, n)
f2 = hall(36, 14, 32, pillars=4, crates=6, barrels=4); f2.put(2, 12, 'v'); f2.put(4, 11, 'r'); f2.put(4, 13, 's')
for c, n in (('R', 2), ('M', 2), ('S', 1), ('G', 1)): f2.scatter(c, n)
add('CASINO DÓBERMAN', 'ESTADIO 2 · NIVEL 2', 'Rocky: "Lavan la plata en un casino de tres pisos. Los Dóberman no dudan: te ven y disparan. Usá las puertas para cortarles la línea de tiro."',
    pal('#321020', '#3d1528', '#16060d', '#ff2f6b', '#080204', -2), 260, [f0, f1, f2], stage=1, breed='doberman')

f0 = offices(38, 13, 4); f0.put(2, 2, 'P'); f0.put(35, 2, '^'); f0.put(12, 2, 'p'); f0.put(22, 11, 'g'); f0.many([(8, 7), (20, 7), (30, 7)], 'o')
for c, n in (('G', 2), ('S', 1), ('C', 2), ('R', 1), ('H', 1)): f0.scatter(c, n)
f1 = hall(38, 14, 23, div=(12, 25), pillars=3, crates=5, barrels=5); f1.put(2, 2, 'v'); f1.put(5, 10, 'm'); f1.put(14, 3, 'r'); f1.put(28, 10, 's')
for c, n in (('M', 2), ('R', 1), ('S', 1), ('G', 2), ('C', 2), ('H', 1)): f1.scatter(c, n)
add('EL LABORATORIO', 'ESTADIO 2 · NIVEL 3', 'Fideo: "Acá preparan la mercadería. Hay químicos por todos lados: cuidado con los barriles y con los rabiosos. Arriba hay un laboratorio grande con rifles."',
    pal('#13302b', '#183a34', '#08140f', '#4dffd2', '#030a08', 3), 200, [f0, f1], stage=1, breed='doberman')

a = offices(44, 14, 5); a.put(2, 7, 'P'); a.put(42, 7, '^'); a.put(5, 2, 'p'); a.put(20, 11, 's'); a.put(36, 2, 'g'); a.put(12, 11, 'g'); a.put(28, 2, 'm'); a.put(28, 11, 'r')
a.many([(10, 7), (20, 7), (30, 7)], 'o')
for c, n in (('C', 5), ('G', 2), ('H', 2), ('S', 1), ('R', 1), ('M', 1), ('K', 1)): a.scatter(c, n)
b = offices(44, 214, 5); b.put(2, 2, 'v'); b.put(20, 2, 'g'); b.put(36, 11, 'm'); b.many([(12, 7), (32, 7)], 'o')
for c, n in (('C', 4), ('G', 2), ('H', 1), ('M', 1), ('S', 1)): b.scatter(c, n)
add('LA PERRERA', 'ESTADIO 2 · NIVEL 4', 'Choco: "Un viejo refugio de perros convertido en cuartel. Celdas por todos lados y perros rabiosos sueltos. Abrí las puertas con cuidado."',
    pal('#2f2415', '#3a2b19', '#150f07', '#ff8a2f', '#070402', 4), 230, [a, b], stage=1, breed='doberman')

f0 = hall(36, 14, 15, div=(12, 24), pillars=3, crates=6, barrels=2); f0.put(2, 6, 'P'); f0.put(33, 2, '^'); f0.put(3, 2, 'p'); f0.put(3, 11, 'b')
for c, n in (('G', 2), ('H', 1), ('R', 1), ('C', 2), ('K', 1)): f0.scatter(c, n)
f1 = offices(36, 25, 4); f1.put(2, 2, 'v'); f1.put(33, 11, '^'); f1.put(12, 2, 's'); f1.put(20, 11, 'g'); f1.put(28, 2, 'r'); f1.many([(6, 7), (18, 7), (30, 7)], 'o')
for c, n in (('S', 1), ('M', 1), ('R', 1), ('G', 1), ('H', 1), ('C', 1)): f1.scatter(c, n)
f2 = hall(36, 16, 35, pillars=5, crates=8, barrels=5); f2.put(2, 14, 'v'); f2.put(4, 12, 'm'); f2.put(5, 14, 'g'); f2.put(6, 12, 'r')
for c, n in (('R', 2), ('M', 2), ('S', 2), ('B', 1), ('G', 1)): f2.scatter(c, n)
add('LA MANSIÓN', 'ESTADIO 2 · NIVEL 5', 'Todos: "La mansión del jefe Dóberman. Tres pisos de guardias y su lugarteniente arriba de todo. Esto recién empieza, Francis."',
    pal('#25133a', '#2f1948', '#100820', '#b24dff', '#050209', -5), 300, [f0, f1, f2], stage=1, breed='doberman', endTitle='FIN DEL AVANCE · CONTINUARÁ')

js = open(LV).read()
js = re.sub(r"\n  // ===== NIVELES GENERADOS.*?(?=\n\];)", "", js, flags=re.S)
body = "\n  // ===== NIVELES GENERADOS (tools/gen_levels.py) =====\n"
for d in LEVELS_NEW:
    body += "  " + json.dumps(d, ensure_ascii=False, indent=2).replace("\n", "\n  ") + ",\n"
js = js.replace("\n];", body.rstrip("\n") + "\n];", 1) if "\n];" in js else js
open(LV, 'w').write(js)
print('levels.js actualizado:', len(LEVELS_NEW), 'niveles nuevos')
