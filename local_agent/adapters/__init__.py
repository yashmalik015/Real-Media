from .blender_adapter import BlenderAdapter
from .resolve_adapter import DaVinciResolveAdapter
from .adobe_houdini_stubs import PremiereProAdapter, AfterEffectsAdapter, HoudiniAdapter


def build_adapter_registry():
    adapters = [
        BlenderAdapter(),
        DaVinciResolveAdapter(),
        PremiereProAdapter(),
        AfterEffectsAdapter(),
        HoudiniAdapter(),
    ]
    return {a.app_id: a for a in adapters}
