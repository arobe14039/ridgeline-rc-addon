# The small lamps of the Unreal Kitchen that lead in the evening: UNREAL=<its folder> python3 tools/kitchen-room/lamps.py writes
# ridgeline/app/lampdata.js, [x, y, z, candela in the evening, reach] each. Those of the tunnel, mouse hole and pantry come with their packs.
import json, os, re, sys, types
here = os.path.dirname(os.path.abspath(__file__))
class Any:
    def __getattr__(self, n): return Any()
    def __call__(self, *a, **k): return Any()
unreal, common = types.ModuleType("unreal"), types.ModuleType("common")
unreal.__getattr__ = common.__getattr__ = lambda n: Any()
sys.modules.update(unreal=unreal, common=common)
L = {}; exec(compile(open(os.environ["UNREAL"] + "/scripts/kitchen/lights.py").read(), "lights.py", "exec"), L)
out = [[*at, c * L["DUSK"], reach] for at, c, reach, color, *_ in L["LIGHTS"] if color is not L["COLD"]]
out += [[x, 20, z, L["TABLE_CANDELA"] * L["DUSK_TABLE"], 46] for x, z in L["TABLE"]]
out += [[*at, L["COUNTER_CANDELA"] * L["DUSK_COUNTER"], 34] for at in L["COUNTER"]]
out += [[*at, L["HIGH_CANDELA"] * L["DUSK_HIGH"], 20] for at in L["HIGH"]]
# The masts are spots that point to the middle of the pitch: here a lamp a little before each.
mx, mz = L["MIDDLE"]
for x, z in L["MASTS"]:
    n = ((mx - x) ** 2 + (mz - z) ** 2) ** .5
    out.append([x + (mx - x) / n * 6, L["MAST_Y"], z + (mz - z) / n * 6, L["MAST_CANDELA"] * L["DUSK_MAST"], 40])
open(here + "/../../ridgeline/app/lampdata.js", "w").write("// Made by tools/kitchen-room/lamps.py from the Unreal Kitchen's lights, do not edit: x, y, z, candela in the evening, reach.\nexport const lamps=" + json.dumps([[round(v, 1) for v in l] for l in out]).replace(" ", "") + "\n")
print(len(out), "lamps")
