# Gives the Playroom's toys the painted look of the maps (paint-textures.py).
# Run it once after "build-larder.mjs <cache> toys": never paint a painted picture again.
#   python3 -I tools/paint-playroom.py
import importlib.util
from pathlib import Path
from PIL import Image
here=Path(__file__).resolve().parent;file=here.parent/'ridgeline/app/scan-toys-color.webp'
spec=importlib.util.spec_from_file_location('paint',here/'paint-textures.py');tool=importlib.util.module_from_spec(spec);spec.loader.exec_module(tool)
tool.paint(Image.open(file).convert('RGB'),4,1.25).save(file,quality=84,method=6);print(file.stat().st_size>>10,'KB')
