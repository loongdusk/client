import { GWindow as GodotGWindow, UIPackage } from "godot";
import { Window } from "../../UI/Window";

export class GodotFairyWindow extends Window {
    protected view: GComponent | null = null;
    protected fairyWindow: GWindow | null = null;

    constructor() {
        super();

        this.view = UIPackage.createObject(this.GetPackageName(), this.GetComponentName()) as unknown as GComponent;
        this.fairyWindow = GodotGWindow.create() as unknown as GWindow;
        this.fairyWindow.contentPane = this.view;

        this.Init();
    }

    Destroy(): void {
        super.Destroy();

        this.fairyWindow?.removeFromParent();
    }

    public OnShow(): void {
        this.fairyWindow?.show();
    }

    public OnHide(): void {
        this.fairyWindow?.hide();
    }

    public GetPackageName(): string {
        return "";
    }

    public GetComponentName(): string {
        return "";
    }

    public GetView(): GComponent | null {
        return this.view;
    }

    public GetChild(name: string): GuiObject | null {
        return this.view?.getChild(name) ?? null;
    }
}
