import { GComponent, UIPackage } from "godot";
import { Binder } from "./Binder";

export interface UIViewClass<T extends UIView = UIView> {
    new (view: GComponent): T;
    readonly PACKAGE: string;
    readonly RESOURCE: string;
    readonly PACKAGE_PATH: string;
}

const loadedPackages: Set<string> = new Set<string>();

export class UIView {
    protected view: GComponent;
    protected binder: Binder = new Binder();
    private initialized: boolean = false;
    private destroyed: boolean = false;

    constructor(view: GComponent) {
        this.view = view;
    }

    protected BindChildren(): void {
    }

    protected OnInitialize(): void {
    }

    protected OnDestroy(): void {
    }

    public Initialize(): this {
        if (!this.initialized && !this.destroyed) {
            this.initialized = true;
            this.BindChildren();
            this.OnInitialize();
        }
        return this;
    }

    public GetView(): GComponent {
        return this.view;
    }

    public GetBinder(): Binder {
        return this.binder;
    }

    public GetChild<T = any>(name: string): T | null {
        return this.view.getChild(name) as any;
    }

    public IsDestroyed(): boolean {
        return this.destroyed;
    }

    public Destroy(): void {
        if (this.destroyed) return;

        this.destroyed = true;
        this.OnDestroy();
        this.binder.Destroy();
    }

    public static EnsurePackage(packagePath: string): void {
        if (!packagePath || loadedPackages.has(packagePath)) return;

        UIPackage.addPackage(packagePath);
        loadedPackages.add(packagePath);
    }

    public static CreateView<T extends UIView>(ctor: UIViewClass<T>): T | null {
        UIView.EnsurePackage(ctor.PACKAGE_PATH);

        const view = UIPackage.createObject(ctor.PACKAGE, ctor.RESOURCE) as GComponent | null;
        if (!view) return null;

        return UIView.WrapView(ctor, view);
    }

    public static WrapView<T extends UIView>(ctor: UIViewClass<T>, view: GComponent): T {
        const instance = new ctor(view);
        instance.Initialize();
        return UIView.Delegate(instance, view) as T;
    }

    public static Delegate<T extends object>(instance: T, view: any): T {
        return new Proxy(instance, {
            get(target: any, prop: string | symbol, receiver: any): any {
                if (prop in target) {
                    const value = Reflect.get(target, prop, target);
                    return typeof value === "function" ? value.bind(target) : value;
                }

                if (typeof prop === "symbol") return undefined;

                try {
                    const value = view[prop];
                    return typeof value === "function" ? value.bind(view) : value;
                } catch {
                    return undefined;
                }
            },
            set(target: any, prop: string | symbol, value: any, receiver: any): boolean {
                if (prop in target) return Reflect.set(target, prop, value, target);

                try {
                    view[prop] = value;
                    return true;
                } catch {
                    return false;
                }
            },
            has(target: any, prop: string | symbol): boolean {
                if (prop in target) return true;

                try {
                    return prop in view;
                } catch {
                    return false;
                }
            },
        });
    }
}
