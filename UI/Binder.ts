import { watch } from './vue/reactivity/watch';
import { UIEvent, UIEventType } from './UIEvents';

export interface BinderHandler {
    SetText?: (comp: any, newValue: string) => void;
    SetTitle?: (comp: any, newValue: string) => void;
    SetIcon?: (comp: any, newValue: string) => void;
    SetVisible?: (comp: any, newValue: boolean) => void;
    SetGrayed?: (comp: any, newValue: boolean) => void;
    SetTouchable?: (comp: any, newValue: boolean) => void;
    SetSelected?: (comp: any, newValue: boolean) => void;
    SetAlpha?: (comp: any, newValue: number) => void;
    SetRotation?: (comp: any, newValue: number) => void;
    SetPosition?: (comp: any, x: number, y: number) => void;
    SetSize?: (comp: any, width: number, height: number) => void;
    SetScale?: (comp: any, x: number, y: number) => void;
    SetSortingOrder?: (comp: any, newValue: number) => void;
    SetColor?: (comp: any, newValue: any) => void;
    SetTitleColor?: (comp: any, newValue: any) => void;
    SetFontSize?: (comp: any, newValue: number) => void;
    SetUBBEnabled?: (comp: any, newValue: boolean) => void;
    SetProgress?: (comp: any, newValue: number) => void;
    SetSlider?: (comp: any, newValue: number) => void;
    SetController?: (comp: any, newValue: number) => void;
    SetLoaderURL?: (comp: any, newValue: string) => void;
    SetProperty?: (comp: any, key: string, newValue: any) => void;
    GetText?: (comp: any) => string;
    GetProperty?: (comp: any, key: string) => any;
    GetObjectKey?: (comp: any) => any;
    OnClick?: (comp: any, callback: any) => void;
    OffClick?: (comp: any) => void;
    OnEvent?: (comp: any, type: number, callback: any) => void;
    OffEvent?: (comp: any, type: number) => void;
    SetListItemRenderer?: (list: any, renderer: (index: number, item: any) => void) => void;
    SetListItemProvider?: (list: any, provider: (index: number) => string) => void;
    SetListVirtual?: (list: any, loop: boolean) => void;
    SetListNumItems?: (list: any, value: number) => void;
}

export interface UIItemClass<T = any> {
    Wrap(comp: any): T;
}

export interface ListBindOptions<TData = any, TItem = any> {
    data: () => TData[];
    render: (index: number, item: TItem, binder: Binder, data: TData) => void;
    itemClass?: UIItemClass<TItem>;
    itemResource?: (index: number, data: TData) => string;
    virtual?: boolean | 'loop';
    autoNumItems?: boolean;
    version?: () => any;
    onClickItem?: (index: number, data: TData, item: TItem) => void;
    scrollToBottom?: () => boolean;
}

export interface VectorValue {
    x: number;
    y: number;
}

export interface SizeValue {
    width: number;
    height: number;
}

export class Binder {
    private watchers: Map<number, () => void> = new Map();
    private childBinders: Map<any, Binder> = new Map();
    private itemViews: Map<any, any> = new Map();
    private itemIndexes: Map<any, number> = new Map();
    private itemDatas: Map<any, any> = new Map();
    private itemComps: Map<any, any> = new Map();
    private list: any = null;
    private listOptions: ListBindOptions | null = null;
    private component: any = null;
    private isDestroyed: boolean = false;
    private keyIndex: number = 0;
    private autoKeyIndex: number = 0;
    public static handler: BinderHandler | null = null;

    public AddWatcher(unwatch: () => void): number {
        if (this.isDestroyed) return 0;

        this.keyIndex++;
        this.watchers.set(this.keyIndex, unwatch);

        return this.keyIndex;
    }

    private WatchValue(getData: () => any, apply: (value: any) => void): number {
        if (this.isDestroyed || !Binder.handler) return 0;

        const watcher = watch(getData, (newValue: any) => {
            apply(newValue);
        }, { immediate: true });

        return this.AddWatcher(watcher);
    }

    public BindProperty<T>(comp: any, getData: () => T, apply: (comp: any, value: T) => void): number {
        return this.WatchValue(getData, (value: T) => {
            apply(comp, value);
        });
    }

    public BindPropertyValue<T>(comp: any, key: string, getData: () => T): number {
        return this.BindProperty(comp, getData, (target, value) => {
            Binder.handler?.SetProperty?.(target, key, value);
        });
    }

    public BindText(comp: any, getData: () => string): number {
        return this.WatchValue(getData, (value: string) => {
            Binder.handler?.SetText?.(comp, value == null ? '' : String(value));
        });
    }

    public BindTitle(comp: any, getData: () => string): number {
        return this.WatchValue(getData, (value: string) => {
            Binder.handler?.SetTitle?.(comp, value == null ? '' : String(value));
        });
    }

    public BindIcon(comp: any, getData: () => string): number {
        return this.WatchValue(getData, (value: string) => {
            Binder.handler?.SetIcon?.(comp, value == null ? '' : String(value));
        });
    }

    public BindVisible(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            Binder.handler?.SetVisible?.(comp, !!value);
        });
    }

    public BindGrayed(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            Binder.handler?.SetGrayed?.(comp, !!value);
        });
    }

    public BindTouchable(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            Binder.handler?.SetTouchable?.(comp, !!value);
        });
    }

    public BindEnabled(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            const enabled = !!value;
            Binder.handler?.SetGrayed?.(comp, !enabled);
            Binder.handler?.SetTouchable?.(comp, enabled);
        });
    }

    public BindSelected(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            Binder.handler?.SetSelected?.(comp, !!value);
        });
    }

    public BindAlpha(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetAlpha?.(comp, Number(value));
        });
    }

    public BindRotation(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetRotation?.(comp, Number(value));
        });
    }

    public BindPosition(comp: any, getData: () => VectorValue): number {
        return this.WatchValue(getData, (value: VectorValue) => {
            Binder.handler?.SetPosition?.(comp, Number(value?.x ?? 0), Number(value?.y ?? 0));
        });
    }

    public BindSize(comp: any, getData: () => SizeValue): number {
        return this.WatchValue(getData, (value: SizeValue) => {
            Binder.handler?.SetSize?.(comp, Number(value?.width ?? 0), Number(value?.height ?? 0));
        });
    }

    public BindScale(comp: any, getData: () => VectorValue): number {
        return this.WatchValue(getData, (value: VectorValue) => {
            Binder.handler?.SetScale?.(comp, Number(value?.x ?? 1), Number(value?.y ?? 1));
        });
    }

    public BindSortingOrder(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetSortingOrder?.(comp, Number(value));
        });
    }

    public BindColor(comp: any, getData: () => any): number {
        return this.WatchValue(getData, (value: any) => {
            Binder.handler?.SetColor?.(comp, value);
        });
    }

    public BindTitleColor(comp: any, getData: () => any): number {
        return this.WatchValue(getData, (value: any) => {
            Binder.handler?.SetTitleColor?.(comp, value);
        });
    }

    public BindFontSize(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetFontSize?.(comp, Number(value));
        });
    }

    public BindAutoSize(comp: any, getData: () => number): number {
        return this.BindPropertyValue(comp, 'autoSize', getData);
    }

    public BindSingleLine(comp: any, getData: () => boolean): number {
        return this.BindPropertyValue(comp, 'singleLine', getData);
    }

    public BindUBBEnabled(comp: any, getData: () => boolean): number {
        return this.WatchValue(getData, (value: boolean) => {
            Binder.handler?.SetUBBEnabled?.(comp, !!value);
        });
    }

    public BindFillAmount(comp: any, getData: () => number): number {
        return this.BindPropertyValue(comp, 'fillAmount', getData);
    }

    public BindPlaying(comp: any, getData: () => boolean): number {
        return this.BindPropertyValue(comp, 'playing', getData);
    }

    public BindFrame(comp: any, getData: () => number): number {
        return this.BindPropertyValue(comp, 'frame', getData);
    }

    public BindListSelectedIndex(list: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetProperty?.(list, 'selectedIndex', Number(value));
        });
    }

    public BindTooltip(comp: any, getData: () => string): number {
        return this.BindPropertyValue(comp, 'tooltips', getData);
    }

    public BindSelectedTitle(comp: any, getData: () => string): number {
        return this.BindPropertyValue(comp, 'selectedTitle', getData);
    }

    public BindSelectedIcon(comp: any, getData: () => string): number {
        return this.BindPropertyValue(comp, 'selectedIcon', getData);
    }

    public BindLoaderURL(comp: any, getData: () => string): number {
        return this.WatchValue(getData, (value: string) => {
            Binder.handler?.SetLoaderURL?.(comp, value == null ? '' : String(value));
        });
    }

    public BindProgress(comp: any, getValue: () => number, getMin?: () => number, getMax?: () => number): number {
        return this.WatchValue(() => {
            return {
                value: getValue(),
                min: getMin ? getMin() : undefined,
                max: getMax ? getMax() : undefined,
            };
        }, (value: { value: number; min?: number; max?: number }) => {
            if (value.min !== undefined) Binder.handler?.SetProperty?.(comp, 'min', value.min);
            if (value.max !== undefined) Binder.handler?.SetProperty?.(comp, 'max', value.max);
            Binder.handler?.SetProgress?.(comp, Number(value.value));
        });
    }

    public BindProgressValue(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetProgress?.(comp, Number(value));
        });
    }

    public BindSlider(comp: any, getValue: () => number, getMin?: () => number, getMax?: () => number): number {
        return this.WatchValue(() => {
            return {
                value: getValue(),
                min: getMin ? getMin() : undefined,
                max: getMax ? getMax() : undefined,
            };
        }, (value: { value: number; min?: number; max?: number }) => {
            if (value.min !== undefined) Binder.handler?.SetProperty?.(comp, 'min', value.min);
            if (value.max !== undefined) Binder.handler?.SetProperty?.(comp, 'max', value.max);
            Binder.handler?.SetSlider?.(comp, Number(value.value));
        });
    }

    public BindController(comp: any, getData: () => number): number {
        return this.WatchValue(getData, (value: number) => {
            Binder.handler?.SetController?.(comp, Number(value));
        });
    }

    public BindValue<T>(comp: any, getData: () => T): number {
        return this.WatchValue(getData, (value: T) => {
            Binder.handler?.SetProperty?.(comp, 'value', value);
        });
    }

    public BindClick(comp: any, callback: (ctx?: any) => void): number {
        if (this.isDestroyed || !Binder.handler) return 0;

        Binder.handler.OnClick?.(comp, callback);
        return this.AddWatcher(() => {
            Binder.handler?.OffClick?.(comp);
        });
    }

    public BindRightClick(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.RIGHTCLICK, callback);
    }

    public BindEnter(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.ENTER, callback);
    }

    public BindExit(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.EXIT, callback);
    }

    public BindRollOver(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.ROLLOVER, callback);
    }

    public BindRollOut(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.ROLLOUT, callback);
    }

    public BindSubmit(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.SUBMIT, callback);
    }

    public BindChanged(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.CHANGED, callback);
    }

    public BindScroll(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.SCROLL, callback);
    }

    public BindScrollEnd(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.SCROLLEND, callback);
    }

    public BindPullDownRelease(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.PULLDOWNRELEASE, callback);
    }

    public BindPullUpRelease(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.PULLUPRELEASE, callback);
    }

    public BindDragStart(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.DRAGSTART, callback);
    }

    public BindDragMove(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.DRAGMOVE, callback);
    }

    public BindDragEnd(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.DRAGEND, callback);
    }

    public BindDrop(comp: any, callback: (ctx?: any) => void): number {
        return this.BindEvent(comp, UIEvent.DROP, callback);
    }

    public BindEvent(comp: any, type: UIEventType, callback: (ctx?: any) => void): number {
        if (this.isDestroyed || !Binder.handler) return 0;

        Binder.handler.OnEvent?.(comp, type, callback);
        return this.AddWatcher(() => {
            Binder.handler?.OffEvent?.(comp, type);
        });
    }

    public BindTextInput(comp: any, getData: () => string, setData: (value: string) => void): number {
        if (this.isDestroyed || !Binder.handler) return 0;

        const watcher = watch(getData, (newValue: string) => {
            Binder.handler?.SetText?.(comp, newValue == null ? '' : String(newValue));
        }, { immediate: true });

        Binder.handler.OnEvent?.(comp, UIEvent.CHANGED, () => {
            const value = Binder.handler?.GetText?.(comp) ?? '';
            if (value !== getData()) setData(value);
        });

        return this.AddWatcher(() => {
            watcher();
            Binder.handler?.OffEvent?.(comp, UIEvent.CHANGED);
        });
    }

    public BindTwoWayText(comp: any, getData: () => string, setData: (value: string) => void): number {
        return this.BindTextInput(comp, getData, setData);
    }

    public CreateChild(key?: string): Binder {
        if (this.isDestroyed) {
            throw new Error('Binder has been destroyed');
        }

        const childKey = key ?? `child_${++this.autoKeyIndex}`;
        const old = this.childBinders.get(childKey);
        old?.Destroy();

        const child = new Binder();
        this.childBinders.set(childKey, child);
        return child;
    }

    public BindComponent(comp: any, key?: string): Binder {
        const binder = this.CreateChild(key);
        binder.component = comp;
        return binder;
    }

    public GetComponent(): any {
        return this.component;
    }

    public GetChildBinder(key: string): Binder | undefined {
        return this.childBinders.get(key);
    }

    public BindList(list: any, options: ListBindOptions, key?: string): Binder {
        const binder = this.CreateChild(key ?? `list_${++this.autoKeyIndex}`);
        binder.SetupList(list, options);
        return binder;
    }

    public BindVirtualList(list: any, options: ListBindOptions, key?: string): Binder {
        return this.BindList(list, { ...options, virtual: options.virtual ?? true }, key);
    }

    public BindLoopList(list: any, options: ListBindOptions, key?: string): Binder {
        return this.BindList(list, { ...options, virtual: 'loop' }, key);
    }

    public SetupList(list: any, options: ListBindOptions): void {
        if (this.isDestroyed || !Binder.handler) return;

        const handler = Binder.handler;
        this.list = list;
        this.listOptions = options;

        handler.SetListItemRenderer?.(list, (index: number, comp: any) => {
            if (this.isDestroyed) return;

            const data = options.data();
            const value = data[index];
            const key = this.GetObjectKey(comp);
            const itemBinder = this.GetItemBinder(key);
            let item = comp;

            if (options.itemClass) {
                item = this.itemViews.get(key);
                if (!item) {
                    item = options.itemClass.Wrap(comp);
                    this.itemViews.set(key, item);
                }
            }

            this.itemIndexes.set(key, index);
            this.itemDatas.set(key, value);
            this.itemComps.set(key, comp);
            options.render(index, item, itemBinder, value);
        });

        if (options.itemResource) {
            handler.SetListItemProvider?.(list, (index: number) => {
                if (this.isDestroyed) return '';

                const data = options.data();
                return options.itemResource?.(index, data[index]) ?? '';
            });
        }

        if (options.virtual) {
            handler.SetListVirtual?.(list, options.virtual === 'loop');
        }

        if (options.onClickItem) {
            this.BindEvent(list, UIEvent.CLICKITEM, (ctx: any) => {
                const comp = ctx?.getData?.() ?? ctx;
                const key = this.GetObjectKey(comp);
                const index = this.itemIndexes.get(key);
                if (index === undefined) return;
                options.onClickItem?.(index, this.itemDatas.get(key), this.itemViews.get(key) ?? comp);
            });
        }

        this.BindEvent(list, UIEvent.SCROLLEND, () => {
            this.PruneItemBinders();
        });

        if (options.autoNumItems !== false) {
            const watchSource = options.version
                ? () => [options.data().length, options.version?.()]
                : () => options.data().length;

            this.AddWatcher(watch(watchSource, () => {
                this.RefreshList();
            }, { immediate: true }));
        }
    }

    public RefreshList(): void {
        if (this.isDestroyed || !Binder.handler || !this.list || !this.listOptions) return;

        const count = this.listOptions.data().length;
        Binder.handler.SetListNumItems?.(this.list, count);

        if (this.listOptions.scrollToBottom?.()) {
            this.list.getScrollPane?.()?.scrollBottom?.(true);
        }
    }

    public PruneItemBinders(): void {
        if (this.isDestroyed || !this.list || !this.listOptions?.virtual) return;

        const list = this.list;

        for (const key of [...this.itemComps.keys()]) {
            const comp = this.itemComps.get(key);
            let visible = true;

            try {
                visible = typeof list.isChildInView === "function" ? list.isChildInView(comp) : true;
            } catch {
                visible = false;
            }

            if (visible) continue;

            this.childBinders.get(key)?.Destroy();
            this.itemViews.get(key)?.Destroy?.();
            this.childBinders.delete(key);
            this.itemViews.delete(key);
            this.itemIndexes.delete(key);
            this.itemDatas.delete(key);
            this.itemComps.delete(key);
        }
    }

    private GetItemBinder(key: any): Binder {
        let binder = this.childBinders.get(key);
        if (!binder) {
            binder = new Binder();
            this.childBinders.set(key, binder);
        }

        binder.Unwatch();
        return binder;
    }

    public GetItemBinderOf(comp: any): Binder | undefined {
        return this.childBinders.get(this.GetObjectKey(comp));
    }

    private GetObjectKey(comp: any): any {
        return Binder.handler?.GetObjectKey?.(comp) ?? comp;
    }

    public Unwatch(): void {
        if (this.isDestroyed) return;

        this.watchers.forEach((unwatch) => {
            unwatch();
        });
        this.watchers.clear();

        this.childBinders.forEach((binder) => {
            binder.Destroy();
        });
        this.childBinders.clear();

        this.itemViews.forEach((view) => {
            view?.Destroy?.();
        });
        this.itemViews.clear();
        this.itemIndexes.clear();
        this.itemDatas.clear();
        this.itemComps.clear();
        this.list = null;
        this.listOptions = null;
    }

    public Destroy(): void {
        if (this.isDestroyed) return;

        this.Unwatch();
        this.isDestroyed = true;
    }

    public IsDestroyed(): boolean {
        return this.isDestroyed;
    }
}
