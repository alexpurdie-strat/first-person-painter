# The letters of the title, cut out of the typeface as flat shapes for the book's cover: blender -b --factory-startup --python blender/letters.py
import bpy, json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); font = bpy.data.fonts.load(os.path.join(root, 'public/fonts/DeliusSwashCaps-Regular.ttf')); out = {}
for ch in sorted(set('WatercolorTown')):
    c = bpy.data.curves.new('t', 'FONT'); c.font = font; c.body = ch; c.size = 1; c.resolution_u = 4; c.fill_mode = 'FRONT' if hasattr(c, 'fill_mode') else c.fill_mode; c.offset = 0.030; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); v = m.vertices; pts = [[round(p.co.x, 4), round(p.co.y, 4)] for p in v]; tri = [i for t in m.loop_triangles for i in t.vertices]
    x = [p[0] for p in pts]; out[ch] = {'p': [n for p in pts for n in p], 't': tri, 'x': [min(x), max(x)]}; print('LETTER', ch, len(tri) // 3, min(x), max(x), max(p[1] for p in pts))
open(os.path.join(root, 'src/town/letters.json'), 'w').write(json.dumps(out, separators=(',', ':')))
