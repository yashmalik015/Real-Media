"""Base adapter interface & capability schema for AW Local Agent."""

class CreativeAppAdapter:
    app_id = "base"
    display_name = "Base Application"
    category = "Creative"
    native_extension = ""

    def detect(self):
        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": False,
            "running": False,
            "version": None,
            "executable": None,
            "capabilities": [],
        }

    def launch(self, project_file=None):
        return {"ok": False, "error": f"{self.display_name} adapter cannot launch yet."}

    def execute_operation(self, operation, params, proj_dir, manifest, cancel_event=None):
        return {"ok": False, "error": f"Operation '{operation}' not supported by {self.display_name}."}
