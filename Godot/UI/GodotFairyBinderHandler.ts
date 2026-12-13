import "./fgui-globals";
import { Callable } from "godot";
import { BinderHandler } from "../../UI/Binder";
import { UIEvent } from "../../UI/UIEvents";

function callMethod(comp: any, name: string, ...args: any[]): boolean {
    if (comp == null) return false;

    const fn = comp[name];
    if (typeof fn !== "function") return false;

    fn.apply(comp, args);
    return true;
}

function setProperty(comp: any, key: string, value: any): void {
    if (comp != null) comp[key] = value;
}

function propertySetter(key: string): string {
    return `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;
}

export class GodotFairyBinderHandler implements BinderHandler {
    public static SetText(comp: any, newValue: string): void {
        if (!callMethod(comp, "setText", newValue)) setProperty(comp, "text", newValue);
    }

    public static SetTitle(comp: any, newValue: string): void {
        if (!callMethod(comp, "setTitle", newValue)) setProperty(comp, "title", newValue);
    }

    public static SetIcon(comp: any, newValue: string): void {
        setProperty(comp, "icon", newValue);
    }

    public static SetVisible(comp: any, newValue: boolean): void {
        if (!callMethod(comp, "setVisible", newValue)) setProperty(comp, "visible", newValue);
    }

    public static SetGrayed(comp: any, newValue: boolean): void {
        if (!callMethod(comp, "setGrayed", newValue)) setProperty(comp, "grayed", newValue);
    }

    public static SetTouchable(comp: any, newValue: boolean): void {
        if (!callMethod(comp, "setTouchable", newValue)) setProperty(comp, "touchable", newValue);
    }

    public static SetSelected(comp: any, newValue: boolean): void {
        setProperty(comp, "selected", newValue);
    }

    public static SetAlpha(comp: any, newValue: number): void {
        if (!callMethod(comp, "setAlpha", newValue)) setProperty(comp, "alpha", newValue);
    }

    public static SetRotation(comp: any, newValue: number): void {
        if (!callMethod(comp, "setRotation", newValue)) setProperty(comp, "rotation", newValue);
    }

    public static SetPosition(comp: any, x: number, y: number): void {
        if (callMethod(comp, "setPosition", x, y)) return;

        setProperty(comp, "x", x);
        setProperty(comp, "y", y);
    }

    public static SetSize(comp: any, width: number, height: number): void {
        if (callMethod(comp, "setSize", width, height)) return;

        setProperty(comp, "width", width);
        setProperty(comp, "height", height);
    }

    public static SetScale(comp: any, x: number, y: number): void {
        if (callMethod(comp, "setScale", x, y)) return;

        setProperty(comp, "scaleX", x);
        setProperty(comp, "scaleY", y);
    }

    public static SetSortingOrder(comp: any, newValue: number): void {
        if (!callMethod(comp, "setSortingOrder", newValue)) setProperty(comp, "sortingOrder", newValue);
    }

    public static SetColor(comp: any, newValue: any): void {
        if (!callMethod(comp, "setColor", newValue)) setProperty(comp, "color", newValue);
    }

    public static SetTitleColor(comp: any, newValue: any): void {
        if (!callMethod(comp, "setTitleColor", newValue)) setProperty(comp, "titleColor", newValue);
    }

    public static SetFontSize(comp: any, newValue: number): void {
        if (!callMethod(comp, "setFontSize", newValue)) setProperty(comp, "fontSize", newValue);
    }

    public static SetUBBEnabled(comp: any, newValue: boolean): void {
        if (!callMethod(comp, "setUBBEnabled", newValue)) setProperty(comp, "ubbEnabled", newValue);
    }

    public static SetProgress(comp: any, newValue: number): void {
        if (!callMethod(comp, "setValue", newValue)) setProperty(comp, "value", newValue);
    }

    public static SetSlider(comp: any, newValue: number): void {
        if (!callMethod(comp, "setValue", newValue)) setProperty(comp, "value", newValue);
    }

    public static SetController(comp: any, newValue: number): void {
        setProperty(comp, "selectedIndex", newValue);
    }

    public static SetLoaderURL(comp: any, newValue: string): void {
        if (!callMethod(comp, "setURL", newValue)) setProperty(comp, "url", newValue);
    }

    public static SetProperty(comp: any, key: string, newValue: any): void {
        if (!callMethod(comp, propertySetter(key), newValue)) setProperty(comp, key, newValue);
    }

    public static GetText(comp: any): string {
        if (comp == null) return "";

        if (typeof comp.getText === "function") {
            const value = comp.getText();
            return value == null ? "" : String(value);
        }

        const value = comp.text;
        return value == null ? "" : String(value);
    }

    public static GetProperty(comp: any, key: string): any {
        if (comp == null) return undefined;

        const getter = `get${key.charAt(0).toUpperCase()}${key.slice(1)}`;
        if (typeof comp[getter] === "function") return comp[getter]();

        return comp[key];
    }

    public static GetObjectKey(comp: any): any {
        if (comp == null) return comp;

        try {
            if (typeof comp.get_instance_id === "function") return comp.get_instance_id();
            if (typeof comp.getInstanceId === "function") return comp.getInstanceId();
        } catch {
            return comp;
        }

        return comp;
    }

    public static OnClick(comp: any, callback: any): void {
        if (comp == null || typeof comp.addClickListener !== "function") return;

        comp.addClickListener(Callable.create(callback));
    }

    public static OffClick(comp: any): void {
        if (comp == null || typeof comp.removeEventListener !== "function") return;

        comp.removeEventListener(UIEvent.CLICK);
    }

    public static OnEvent(comp: any, type: number, callback: any): void {
        if (comp == null || typeof comp.addEventListener !== "function") return;

        comp.addEventListener(type, Callable.create(callback));
    }

    public static OffEvent(comp: any, type: number): void {
        if (comp == null || typeof comp.removeEventListener !== "function") return;

        comp.removeEventListener(type);
    }

    public static SetListItemRenderer(list: any, renderer: (index: number, item: any) => void): void {
        if (list == null || typeof list.setItemRenderer !== "function") return;

        list.setItemRenderer(Callable.create((index: number, item: any) => {
            renderer(index, item);
        }));
    }

    public static SetListItemProvider(list: any, provider: (index: number) => string): void {
        if (list == null || typeof list.setItemProvider !== "function") return;

        list.setItemProvider(Callable.create((index: number) => {
            return provider(index);
        }));
    }

    public static SetListVirtual(list: any, loop: boolean): void {
        if (list == null) return;

        if (loop) callMethod(list, "setVirtualAndLoop");
        else callMethod(list, "setVirtual");
    }

    public static SetListNumItems(list: any, value: number): void {
        callMethod(list, "setNumItems", value);
    }
}
