"""Create a web-safe Torn ACL model without dark surgical guide markings.

The Torn ACL model shares one anatomy material, so the guide marks cannot be
removed by deleting a dedicated material slot. This Blender cleanup assigns a
transparent export material only to the dark, linear guide surfaces identified
outside the anatomy. A small upper marker is covered with cartilage grey to
avoid punching a hole through the nearby joint surface.

Usage from Blender:
  blender --background --factory-startup --python scripts/clean-acl-torn-model.py -- \
    input.glb output.glb [cleaned.blend]
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


TARGET_MATERIAL = "MAT_Torn_ACL_RealityKit_PBR"

# Lines measured from the imported anatomy mesh. The tubes expand the dark
# texture mask around the rod-like guide parts while excluding tissue and red
# injury surfaces.
GUIDE_TUBES = (
    ((0.21703, 0.09054, 0.27656), (-0.71896, -0.55344, -0.42048), -0.07695, 0.05024, 0.0115),
    ((0.18019, 0.16749, -0.15018), (-0.94386, 0.32137, -0.07651), -0.03877, 0.03329, 0.0070),
    ((0.21664, 0.11435, 0.07456), (-0.61115, -0.72164, -0.32517), -0.08176, 0.11169, 0.0100),
    ((0.06971, -0.23729, 0.13144), (-0.98317, 0.07586, 0.16622), -0.03342, 0.03918, 0.0050),
    ((0.07025, -0.21141, -0.02010), (-0.95931, 0.09693, 0.26518), -0.04259, 0.06359, 0.0100),
    ((0.07803, -0.19760, -0.28186), (-0.99994, 0.00877, 0.00608), -0.03832, 0.04529, 0.0050),
    ((0.05592, -0.24640, -0.03379), (-0.98626, -0.15684, -0.05179), -0.02778, 0.02723, 0.0040),
    ((0.04679, -0.19912, 0.01269), (-0.97910, 0.06971, 0.19105), -0.02856, 0.03142, 0.0110),
    ((0.04891, -0.21329, 0.12698), (0.03746, 0.24962, 0.96762), -0.02916, 0.01892, 0.0060),
)


def clear_scene() -> None:
    # Background startup files do not always expose an Object-mode context.
    # Removing data blocks directly keeps this import deterministic.
    for item in list(bpy.data.objects):
        bpy.data.objects.remove(item, do_unlink=True)
    for datablocks in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def configure_alpha_material(name: str) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 0.0)
    principled.inputs["Alpha"].default_value = 0.0
    principled.inputs["Roughness"].default_value = 1.0
    material.diffuse_color = (0.0, 0.0, 0.0, 0.0)
    if hasattr(material, "surface_render_method"):
        material.surface_render_method = "DITHERED"
    if hasattr(material, "blend_method"):
        material.blend_method = "BLEND"
    if hasattr(material, "use_transparent_shadow"):
        material.use_transparent_shadow = False
    return material


def configure_cartilage_patch(name: str) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    # Close to the surrounding meniscus/cartilage tone in the supplied model.
    principled.inputs["Base Color"].default_value = (0.47, 0.58, 0.67, 1.0)
    principled.inputs["Roughness"].default_value = 0.68
    material.diffuse_color = (0.47, 0.58, 0.67, 1.0)
    return material


def source_texture(material: bpy.types.Material) -> bpy.types.Image:
    if not material.use_nodes or not material.node_tree:
        raise RuntimeError(f"{material.name} has no node-based texture material")
    texture = next((node for node in material.node_tree.nodes if node.type == "TEX_IMAGE" and node.image), None)
    if texture is None:
        raise RuntimeError(f"{material.name} has no base-color image texture")
    return texture.image


def sample_face_rgb(
    mesh: bpy.types.Mesh,
    polygon: bpy.types.MeshPolygon,
    pixels: np.ndarray,
    width: int,
    height: int,
) -> np.ndarray:
    uv_layer = mesh.uv_layers.active
    values = []
    for loop_index in polygon.loop_indices:
        uv = uv_layer.data[loop_index].uv
        column = int(round((uv.x % 1.0) * (width - 1)))
        row = int(round((uv.y % 1.0) * (height - 1)))
        values.append(pixels[row, column, :3])
    return np.mean(values, axis=0)


def polygon_centre(mesh: bpy.types.Mesh, polygon: bpy.types.MeshPolygon) -> Vector:
    return sum((mesh.vertices[index].co for index in polygon.vertices), Vector()) / len(polygon.vertices)


def within_tube(point: Vector) -> bool:
    for centre_values, direction_values, projection_start, projection_end, radius in GUIDE_TUBES:
        centre = Vector(centre_values)
        direction = Vector(direction_values).normalized()
        offset = point - centre
        projection = offset.dot(direction)
        if projection_start - 0.004 <= projection <= projection_end + 0.004:
            radial = offset - direction * projection
            if radial.length <= radius:
                return True
    return False


def dark_and_neutral(rgb: np.ndarray, limit: float = 0.50, chroma_limit: float = 0.11) -> bool:
    return float(np.mean(rgb)) < limit and float(np.max(rgb) - np.min(rgb)) < chroma_limit


def select_for_removal(point: Vector, rgb: np.ndarray) -> bool:
    if not dark_and_neutral(rgb):
        return False
    # Keep the cleanup constrained to external guides and the measured guide runs.
    external_guide_zone = point.x > 0.15 or point.y < -0.19
    return external_guide_zone or within_tube(point)


def upper_marker_patch(point: Vector, rgb: np.ndarray) -> bool:
    # A short dark dash sits on the upper joint surface. Cover it with a local
    # cartilage shade instead of making this surface transparent.
    return point.y > 0.22 and 0.045 < point.x < 0.115 and dark_and_neutral(rgb, limit=0.52, chroma_limit=0.12)


def main() -> None:
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    if len(arguments) not in (2, 3):
        raise SystemExit("Expected input GLB, output GLB, and optional cleaned Blend file paths.")

    source = Path(arguments[0]).resolve()
    destination = Path(arguments[1]).resolve()
    blend_destination = Path(arguments[2]).resolve() if len(arguments) == 3 else None
    if not source.is_file():
        raise SystemExit(f"Missing source model: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    if blend_destination:
        blend_destination.parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(source))
    # This untextured helper sphere is part of the supplied GLB but not the
    # anatomy study. Removing it keeps the browser's default framing faithful
    # to the knee rather than an invisible oversized placeholder.
    for item in [item for item in bpy.data.objects if item.name == "Icosphere"]:
        bpy.data.objects.remove(item, do_unlink=True)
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

    mesh = model.data
    source_index = next(index for index, material in enumerate(mesh.materials) if material and material.name == TARGET_MATERIAL)
    source_material = mesh.materials[source_index]
    image = source_texture(source_material)
    width, height = image.size
    raw_pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(raw_pixels)
    pixels = raw_pixels.reshape((height, width, 4))

    transparent_index = len(mesh.materials)
    mesh.materials.append(configure_alpha_material("MAT_Torn_Guide_Cleanup"))
    cartilage_index = len(mesh.materials)
    mesh.materials.append(configure_cartilage_patch("MAT_Torn_Cartilage_Patch"))

    removed_faces = 0
    patched_faces = 0
    for polygon in mesh.polygons:
        if polygon.material_index != source_index:
            continue
        centre = model.matrix_world @ polygon_centre(mesh, polygon)
        rgb = sample_face_rgb(mesh, polygon, pixels, width, height)
        if upper_marker_patch(centre, rgb):
            polygon.material_index = cartilage_index
            patched_faces += 1
        elif select_for_removal(centre, rgb):
            polygon.material_index = transparent_index
            removed_faces += 1
    mesh.update()

    bpy.ops.object.select_all(action="DESELECT")
    model.select_set(True)
    parent = model.parent
    while parent:
        parent.select_set(True)
        parent = parent.parent
    bpy.context.view_layer.objects.active = model
    if blend_destination:
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_destination))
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
        "CLEAN_ACL_TORN",
        {
            "transparent_guide_faces": removed_faces,
            "patched_upper_marker_faces": patched_faces,
            "total_faces": len(mesh.polygons),
            "output": str(destination),
        },
    )


if __name__ == "__main__":
    main()
