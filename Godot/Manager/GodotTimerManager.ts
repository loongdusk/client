import { Entity } from '../../Core/Entity';

export default class GodotTimerManager extends Entity {
    private static instance: GodotTimerManager;
    private timers: Map<number, TimerInfo> = new Map();
    private timerIdCounter: number = 0;

    public static GetInstance(): GodotTimerManager {
        if (!GodotTimerManager.instance) {
            GodotTimerManager.instance = new GodotTimerManager();
        }
        return GodotTimerManager.instance;
    }

    SetTimeout(callback: Function, delay: number): number {
        this.timerIdCounter++;
        const timerId = this.timerIdCounter;
        
        const timerInfo: TimerInfo = {
            id: timerId,
            callback: callback,
            delay: delay,
            startTime: Date.now(),
            repeat: false,
            interval: 0
        };
        
        this.timers.set(timerId, timerInfo);
        return timerId;
    }

    SetInterval(callback: Function, interval: number): number {
        this.timerIdCounter++;
        const timerId = this.timerIdCounter;
        
        const timerInfo: TimerInfo = {
            id: timerId,
            callback: callback,
            delay: interval,
            startTime: Date.now(),
            repeat: true,
            interval: interval
        };
        
        this.timers.set(timerId, timerInfo);
        return timerId;
    }

    ClearTimeout(timerId: number): void {
        this.timers.delete(timerId);
    }

    ClearInterval(timerId: number): void {
        this.timers.delete(timerId);
    }

    Update(deltaTime: number): void {
        const now = Date.now();
        const finishedTimers: number[] = [];

        this.timers.forEach((timerInfo, timerId) => {
            const elapsed = now - timerInfo.startTime;
            
            if (elapsed >= timerInfo.delay) {
                try {
                    timerInfo.callback();
                } catch (error) {
                    console.error("Timer callback error:", error);
                }
                
                if (timerInfo.repeat) {
                    timerInfo.startTime = now;
                } else {
                    finishedTimers.push(timerId);
                }
            }
        });

        finishedTimers.forEach(timerId => {
            this.timers.delete(timerId);
        });
    }
}

interface TimerInfo {
    id: number;
    callback: Function;
    delay: number;
    startTime: number;
    repeat: boolean;
    interval: number;
}
