#include "Inc/FrameClock.h"
#include "Inc/PcmQueue.h"
#include <cassert>
#include <deque>
#include <random>
#include <cstdio>
// Host-only stand-ins for the clock and the single-threaded lock.
using KSPIN_LOCK = int;
using KIRQL = int;
using ULONGLONG = unsigned long long;
static ULONGLONG tick;
void KeInitializeSpinLock(int* n) { *n=0; }
void KeAcquireSpinLock(int* n,int* old) { assert(!*n); *n=1; *old=0; }
void KeReleaseSpinLock(int* n,int) { assert(*n); *n=0; }
ULONGLONG KeQueryInterruptTime() {return tick;}
#include "Inc/PichetBus.h"
int main() {
    unsigned carry = 0;
    ULONGLONG total = 0, bytes = 0;
    for (unsigned i = 0; i < 100000; ++i) {
        const unsigned delta = (i * 3719) % 31007;
        auto move = FrameClock::Advance(delta, carry);
        total += delta; bytes += move.bytes; carry = move.fraction;
        assert(bytes == total * 48000 / 10000000 * 4);
        assert(move.bytes % 4 == 0);
    }
    assert(FrameClock::Advance(600000000ULL,0).bytes == 60*192000);
    assert(FrameClock::Advance(~0ULL,0).bytes == 600*192000);
    puts("PASS: 100000 sub-millisecond clock steps, 60s gap and suspension bound");
    PichetBus bus{};
    bus.Initialize();
    unsigned char frame[]={1,2,3,4}, out[4]={};
    auto put=[&]{bus.Transfer(false,frame,4);};
    auto check=[&](bool expect){
        bus.Transfer(true,out,4);
        for(unsigned j=0;j<4;++j)assert(out[j]==(expect?frame[j]:0));
    };
    bus.State(false,true);put();bus.State(true,true);check(false);
    put();check(true);check(false);
    put();tick+=1000001;check(false);
    for (int i=0;i<12;i++) {tick+=100000;put();}
    check(false);put();check(true);
    put();bus.Restrict(true);check(false);put();check(false);
    bus.Restrict(false);put();bus.State(false,false);check(false);
    bus.State(false,true);put();check(true);
    puts("PASS: run, pause, restriction, stale frames and restart");
    PcmQueue q{};
    std::deque<unsigned> expected;
    std::mt19937 rng(86);
    unsigned block[6000];
    for (unsigned i=0; i<20000; ++i) {
        const unsigned n = i%47 ? rng()%768 : 6000;
        if(i%229==0) { expected.clear(); q.Reset(); }
        if (rng()&1) {
            for(unsigned j=0;j<n;++j) {
                block[j]=rng();
                expected.push_back(block[j]);
                if(expected.size()>4800)expected.pop_front();
            }
            q.Push(reinterpret_cast<unsigned char*>(block),n*4);
        } else {
            q.Pull(reinterpret_cast<unsigned char*>(block),n*4);
            for(unsigned j=0;j<n;++j) {
                assert(block[j]==(expected.empty()?0:expected.front()));
                if(!expected.empty())expected.pop_front();
            }
        }
        assert(q.used==expected.size()*4);
    }
    puts("PASS: 20000 randomized PCM transfers, overflow, silence and reset");
}
