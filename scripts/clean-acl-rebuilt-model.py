"""Create the web-safe ACL reconstruction model without surgical-metal overlays.

Usage from Blender:
  blender --background --factory-startup --python scripts/clean-acl-rebuilt-model.py -- \
    input.glb output.glb
"""

from __future__ import annotations

import sys
from pathlib import Path

import bmesh
import bpy


TARGET_MATERIAL = "MAT_Gunmetal_Surgical_Metal_Wash_PBR"


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def main() -> None:
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    if len(arguments) != 2:
        raise SystemExit("Expected input GLB and output GLB paths.")

    source = Path(arguments[0]).resolve()
    destination = Path(arguments[1]).resolve()
    if not source.is_file():
        raise SystemExit(f"Missing source model: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(source))
    meshes = [item for item in bpy.context.scene.objects if item.type == "MESH"]
    model = next(
        (
            item
            for item in meshes
            if any(material and material.name == TARGET_MATERIAL for material in item.data.materials)
        ),
        None,
    )
    if model is None:
        raise RuntimeError(f"Could not find a mesh with {TARGET_MATERIAL}; found {[item.name for item in meshes]}")
    material_index = next(index for index, material in enumerate(model.data.materials) if material and material.name == TARGET_MATERIAL)

    mesh = model.data
    before_faces = len(mesh.polygons)
    before_dark_faces = sum(polygon.material_index == material_index for polygon in mesh.polygons)
    geometry = bmesh.new()
    geometry.from_mesh(mesh)
    faces_to_remove = [face for face in geometry.faces if face.material_index == material_index]
    bmesh.ops.delete(geometry, geom=faces_to_remove, context="FACES_ONLY")
    geometry.to_mesh(mesh)
    geometry.free()
    mesh.update()
    after_dark_faces = sum(polygon.material_index == material_index for polygon in mesh.polygons)

    bpy.ops.object.select_all(action="DESELECT")
    model.select_set(True)
    bpy.context.view_layer.objects.active = model
    bpy.ops.export_scene.gltf(
        filepath=str(destination),
        export_format="GLB",
        use_selection=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )

    print(
        "CLEAN_ACL_REBUILT",
        {
            "removed_faces": before_dark_faces,
            "remaining_dark_faces": after_dark_faces,
            "total_faces_before": before_faces,
            "total_faces_after": len(mesh.polygons),
            "output": str(destination),
        },
    )


if __name__ == "__main__":
    main()
