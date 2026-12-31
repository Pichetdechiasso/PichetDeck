#pragma once
#include "PcmQueue.h"

// The adapter enforces a single instance and one hardware stream per direction.
// The shared-mode Windows audio engine handles application fan-in and fan-out.
struct PichetBus {
    KSPIN_LOCK lock;
    PcmQueue queue;
    bool render, capture, restricted;
    ULONGLONG updated, lastPull;

    void Initialize() {
        KeInitializeSpinLock(&lock);
        render = capture = restricted = false;
        updated = lastPull = 0;
        queue.Reset();
    }

    void State(bool input, bool active) {
        KIRQL irql;
        KeAcquireSpinLock(&lock, &irql);
        bool& flag = input ? capture : render;
        if (flag != active) { queue.Reset(); lastPull = 0; }
        flag = active;
        KeReleaseSpinLock(&lock, irql);
    }

    void Restrict(bool block) {
        KIRQL irql;
        KeAcquireSpinLock(&lock, &irql);
        restricted = block;
        queue.Reset();
        KeReleaseSpinLock(&lock, irql);
    }

    void Transfer(bool input, unsigned char* data, unsigned count) {
        KIRQL irql;
        KeAcquireSpinLock(&lock, &irql);
        const auto now = KeQueryInterruptTime();
        if (now - updated > 1000000ULL || restricted || !capture || !render)
            queue.Reset();
        if (input) {
            // Render may continue during a capture stall. Never replay that backlog.
            if (lastPull && now - lastPull > 1000000ULL) queue.Reset();
            lastPull = now;
            queue.Pull(data, count);
        }
        else if (capture && render && !restricted) {
            queue.Push(data, count);
            updated = now;
        }
        KeReleaseSpinLock(&lock, irql);
    }
};
extern PichetBus g_Pichet;

