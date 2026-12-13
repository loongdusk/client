/// <reference path="../../UI/fairygui.d.ts" />

const flag = "__fguiGlobalsRegistered";
const g = globalThis as Record<string, unknown>;

const FguiRelationType = {
    LeftLeft: 0,
    LeftCenter: 1,
    LeftRight: 2,
    CenterCenter: 3,
    RightLeft: 4,
    RightCenter: 5,
    RightRight: 6,
    TopTop: 7,
    TopMiddle: 8,
    TopBottom: 9,
    MiddleMiddle: 10,
    BottomTop: 11,
    BottomMiddle: 12,
    BottomBottom: 13,
    Width: 14,
    Height: 15,
} as const;

function jsEnumKeyToGd(name: string): string {
    return name.replace(/([A-Z])/g, "_$1").replace(/^_/, "").toUpperCase();
}

function ensureGuiObjectEnumAliases(GuiObject: Record<string, unknown>): void {
    if ((GuiObject as { __fguiEnumPatched?: boolean }).__fguiEnumPatched) {
        return;
    }
    (GuiObject as { __fguiEnumPatched?: boolean }).__fguiEnumPatched = true;

    const rt = GuiObject.RelationType as Record<string, number> | undefined;
    const source: Record<string, number> = rt ?? { ...FguiRelationType };

    for (const jsKey of Object.keys(source)) {
        const value = source[jsKey];
        if (typeof value !== "number") continue;

        const gdKey = jsEnumKeyToGd(jsKey);
        if (!(gdKey in GuiObject)) {
            try {
                Object.defineProperty(GuiObject, gdKey, {
                    value,
                    enumerable: true,
                    configurable: true,
                });
            } catch {
            }
        }
    }

    if (rt == null && !("RelationType" in GuiObject)) {
        try {
            Object.defineProperty(GuiObject, "RelationType", {
                value: { ...FguiRelationType },
                enumerable: true,
                configurable: true,
            });
        } catch {
        }
    }
}

function fguiGroupName(obj: GuiObject | null | undefined): string {
    if (obj == null) return "";

    const record = obj as unknown as Record<string, unknown>;
    let grp: unknown = null;

    if (typeof record.getGroup === "function") {
        grp = (record.getGroup as () => unknown)();
    } else if ("group" in record) {
        grp = record.group;
    }

    if (grp == null) return "";

    const group = grp as Record<string, unknown>;
    if (typeof group.getName === "function") {
        return String((group.getName as () => string)());
    }
    if (typeof group.name === "string") {
        return group.name;
    }
    return String(group.name ?? "");
}

if (!g[flag]) {
    g[flag] = true;
    g.FguiRelationType = FguiRelationType;
    g.fguiGroupName = fguiGroupName;

    const getMod = (): Record<string, unknown> =>
        require("godot.lib.api") as Record<string, unknown>;

    const names = [
        "DragDropManagerHelper",
        "FguiEventContext",
        "GButton",
        "GComponent",
        "GController",
        "GLabel",
        "GList",
        "GLoader",
        "GPopupMenu",
        "GProgressBar",
        "GRichTextField",
        "GRoot",
        "GTextField",
        "GTree",
        "GTreeNode",
        "GTweenHelper",
        "GTweener",
        "GWindow",
        "ScrollPane",
        "Transition",
        "UIConfigHelper",
        "UIEventDispatcher",
        "UIPackage",
        "randf",
        "randi",
    ] as const;

    for (const name of names) {
        Object.defineProperty(g, name, {
            get(): unknown {
                return getMod()[name];
            },
            enumerable: true,
            configurable: true,
        });
    }

    Object.defineProperty(g, "GuiObject", {
        get(): unknown {
            const cls = getMod().GuiObject as Record<string, unknown>;
            ensureGuiObjectEnumAliases(cls);
            return cls;
        },
        enumerable: true,
        configurable: true,
    });

    Object.defineProperty(g, "FGUIEventContext", {
        get(): unknown {
            return getMod().FguiEventContext;
        },
        enumerable: true,
        configurable: true,
    });
}

export {};
