## Day 1 — C++ CP Bridge, Big-O & `std::vector`

**Contents:** [Watchlist](#day-1-personal-watchlist) · [Notes](#1-contest-skeleton--multi-test-case-pattern) · [Solved Problems](#day-1--solved-problems--solutions-5--5-ac)

## Day 1 Personal Watchlist

> ⚠️ **Read this before a contest**
>
> 1. **Fast I/O Argument:** Always write `ios::sync_with_stdio(false);`. Empty `()` defaults to `true` (sync stays ON!).
> 2. **Ternary Precedence:** Wrap a ternary inside `cout` in parentheses: `cout << (found ? "YES\n" : "NO\n");`
> 3. **Output Discipline:** Use `'\n'` (not `endl`) and match the case in the statement (`"YES\n"`, `"NO\n"`, `"HARD\n"`).
> 4. **Input Order & Scope:** Read `cin >> n;` **before** `vector<int> a(n);`, close `}` right after the input loop, and never `return`/`break` mid-read in multi-test-case problems.
> 5. **Boolean Polarity:** Dry-run `n = 1` in your head to check that `true`/`false` prints the right word.

---

### 1. Contest Skeleton & Multi-Test-Case Pattern

```cpp
#include <bits/stdc++.h>
using namespace std;

using ll = long long;

void solve() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i]; // ALWAYS read ALL input before break/return!
    // Process & print with '\n'
}

int main() {
    ios::sync_with_stdio(false); // MUST pass false (empty () defaults to true = SLOW!)
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) solve();         // Local vars inside solve() auto-reset every test case
    return 0;
}
```

- **Why `'\n'` over `endl`:** `endl` forces a slow flush on every print. With many outputs this can cause TLE.
- **Why read all input first:** Returning early mid-loop leaves unread integers in `cin` that corrupt Test Case #2.

### 2. Integer Limits & Silent Overflow

| Type | Max Value | Safe For |
| --- | --- | --- |
| `int` (32-bit) | $2.1 \times 10^9$ | Indices, counts, single values $\le 10^9$ (comparing only) |
| `long long` (`ll`, 64-bit) | $9.2 \times 10^{18}$ | Sums, products, capacities, or any value $> 2 \times 10^9$ |

```cpp
int a = 100000, b = 100000;
long long bad  = a * b;       // OVERFLOW! int * int overflows BEFORE assigning
long long good = 1LL * a * b; // SAFE! 1LL promotes to 64-bit first
```

### 3. Time & Space Complexity (60-Second Guide)

- **Time = Loops (CPU):** No loop $\rightarrow O(1)$ · Single or separate loops $\rightarrow O(n)$ (`2n` drops constant) · `std::sort` $\rightarrow O(n \log n)$ · Nested loop $\rightarrow O(n^2)$ · With `t` test cases $\rightarrow O(t \cdot \text{work per test})$.
- **Space = Storage (RAM):** Single variables $\rightarrow O(1)$ · `vector<int> a(n)` $\rightarrow O(n)$ (even if you loop over it in $O(n^2)$ time) · 2D `n × n` grid $\rightarrow O(n^2)$.
- **Count (`N`) vs. Value (`a[i]`):** `N` controls Time/Space · `a[i]` controls Data Type (`int` vs `long long`). Raising `a[i]` to $10^{15}$ with $N = 10^5$ does **NOT** cause TLE. It only requires `long long`!

| Constraint on `N` | Max Safe Complexity (about $10^8$ ops/sec) |
| --- | --- |
| $N \le 100$ | $O(N^3)$ or $O(N^4)$ |
| $N \le 3000$ | $O(N^2)$, since $3000^2 = 9 \times 10^6 < 10^8$ |
| $N \le 10^5$ to $2 \times 10^5$ | $O(N)$ or $O(N \log N)$, never $O(N^2)$ because $(10^5)^2 = 10^{10}$ gives TLE |
| $N \le 10^9$ | $O(\sqrt{N})$, $O(\log N)$ or $O(1)$ |

### 4. `std::vector<T>` Essentials

```cpp
vector<int> a;                // [] (size 0)
vector<int> b(n);             // [0, 0, ..., 0] (size n)
vector<int> c(n, -1);         // [-1, -1, ..., -1] (size n)
vector<int> d = {10, 20, 30}; // pre-filled

a.push_back(x); a.pop_back(); // O(1) append / remove back
a.front(); a.back(); a.size(); a.empty(); a.clear();

for (int x : b) { }           // x is a copy (editing x won't change b)
for (int &x : b) cin >> x;    // '&' reference modifies b[i] directly
```

- **4 Classic Traps:**
  1. Never index `a[0]` on an empty vector (Runtime Error or garbage).
  2. Don't mix `vector<int> a(n)` with `a.push_back(x)` (you get `n` leading zeros!).
  3. Valid indices for size `n` are `0 .. n - 1` (`a[n]` is out of bounds).
  4. `.size()` is unsigned, so cast before subtracting: `(int)a.size() - 1`.

### 5. Problem-Solving Method & 3 Day-1 Patterns

**4-Step Method to Crack Any Problem:**

1. Delete the story, keep only Input / Allowed Moves / Output.
2. Ask *"What is the smallest/simplest valid choice?"*
3. Trace the sample by hand.
4. Translate into clean code.

**Patterns:**

- **Existence Flag:** Read full input into `a`, scan with `bool found = false;`, then `found = true; break;`.
- **Longest Streak (`cur` vs `best`):** `cur` is the current run (resets to `0` on failure), `best` is the all-time high (never resets). Update `best = max(best, cur);` **inside** the match branch, or a streak at the end of the array is missed.
- **Minimum Element:** `sort(a.begin(), a.end())` puts the min at `a[0]` in $O(n \log n)$, or scan for `min_idx` in $O(n)$.

---

## Day 1 — Solved Problems & Solutions (5 / 5 AC)

| # | Problem | Pattern | Time / Space | Core Takeaway |
| --- | --- | --- | --- | --- |
| 1 | CF 1030A — In Search of an Easy Problem | Existence flag | $O(n)$ / $O(n)$, or $O(1)$ space | Check boolean polarity (`found ? "HARD" : "EASY"`) |
| 2 | CF 1878A — How Much Does Daytona Cost? | Size-1 trick + scan | $O(t \cdot n)$ / $O(n)$ | A length-1 slice `[k]` is enough; parenthesize `?:` |
| 3 | CF 1829B — Blank Space | Longest streak | $O(t \cdot n)$ / $O(n)$ | Track `cur` & `best`; close `}` after input loop |
| 4 | CF 1873B — Good Kid | `sort` + min `+1` | $O(t \cdot n \log n)$ / $O(n)$ | `+1` the smallest digit; use `ll` for products |
| 5 | UTA Fall-26 Prelim A (B) — Jason's Registration Check | Linear scan | $O(n)$ / $O(n)$ | Read `n` before `vector(n)` |

### 1. [CF 1030A — In Search of an Easy Problem](https://codeforces.com/contest/1030/problem/A)

- **Problem:** Given $n$ opinions ($1 \le n \le 100$), each `0` or `1`, print `HARD` if any opinion is `1`, else `EASY`.
- **Key Idea:** Linear scan with a `bool found` flag. It can also run in $O(1)$ space by reading each value into one `int x`.

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    bool found = false;
    for(int i = 0; i < n; i++){
        if(a[i] == 1){
            found = true;
            break;
        }
    }
    cout << (found ? "HARD\n" : "EASY\n");
    return 0;
}
```

### 2. [CF 1878A — How Much Does Daytona Cost?](https://codeforces.com/contest/1878/problem/A)

- **Problem:** $t \le 1000$ test cases. Given array `a` ($n \le 100$) and `k`, is there a contiguous subsegment where `k` is strictly the most frequent element?
- **Key Proof:** Pick the length-1 subsegment `[k]`: `k` appears once and every other value appears zero times. So the answer is `YES` if and only if `k` exists in `a`.

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    bool found = false;
    for(int i = 0; i < n; i++){
        if(a[i] == k){
            found = true;
            break;
        }
    }
    cout << (found ? "YES\n" : "NO\n");
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 3. [CF 1829B — Blank Space](https://codeforces.com/contest/1829/problem/B)

- **Problem:** $t \le 1000$ test cases. Given binary array `a` ($n \le 100$), find the longest contiguous run of `0`s.
- **Key Idea:** Keep `count` (current streak, resets on `1`) and `best` (highest streak so far).

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    int count = 0, best = 0;
    for(int i = 0; i < n; i++){
        if(a[i] == 0){
            count++;
            best = max(best, count);
        }
        else{
            count = 0;
        }
    }
    cout << best << '\n';
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 4. [CF 1873B — Good Kid](https://codeforces.com/contest/1873/problem/B)

- **Problem:** $t \le 10^4$ test cases. Given $n \le 9$ digits (0 to 9), add `1` to exactly one digit to maximize the product of all digits.
- **Key Idea:** Adding `1` to the smallest digit always gives the maximum product, zeros included.

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    sort(a.begin(), a.end());
    a[0]++;
    long long product = 1;
    for(int i = 0; i < n; i++){
        product *= a[i];
    }
    cout << product << '\n';
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 5. UTA Fall-26 Prelim A (Problem B) — Jason's Registration Check

- **Problem:** Single test case ($1 \le N \le 10^5$, $1 \le a_i, X \le 10^9$). Print `YES` if `X` is in the list of `N` IDs, else `NO`.

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n);
    for(int &v : a) cin >> v;
    int x;
    cin >> x;
    bool found = false;
    for(int v : a){
        if(v == x){
            found = true;
            break;
        }
    }
    cout << (found ? "YES\n" : "NO\n");
    return 0;
}
```## Day 1 — C++ CP Bridge, Big-O & `std::vector`

**Contents:** [Watchlist](#day-1-personal-watchlist) · [Notes](#1-contest-skeleton--multi-test-case-pattern) · [Solved Problems](#day-1--solved-problems--solutions-5--5-ac)

## Day 1 Personal Watchlist

> ⚠️ **Read this before a contest**
>
> 1. **Fast I/O Argument:** Always write `ios::sync_with_stdio(false);`. Empty `()` defaults to `true` (sync stays ON!).
> 2. **Ternary Precedence:** Wrap a ternary inside `cout` in parentheses: `cout << (found ? "YES\n" : "NO\n");`
> 3. **Output Discipline:** Use `'\n'` (not `endl`) and match the case in the statement (`"YES\n"`, `"NO\n"`, `"HARD\n"`).
> 4. **Input Order & Scope:** Read `cin >> n;` **before** `vector<int> a(n);`, close `}` right after the input loop, and never `return`/`break` mid-read in multi-test-case problems.
> 5. **Boolean Polarity:** Dry-run `n = 1` in your head to check that `true`/`false` prints the right word.

---

### 1. Contest Skeleton & Multi-Test-Case Pattern

```cpp
#include <bits/stdc++.h>
using namespace std;

using ll = long long;

void solve() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i]; // ALWAYS read ALL input before break/return!
    // Process & print with '\n'
}

int main() {
    ios::sync_with_stdio(false); // MUST pass false (empty () defaults to true = SLOW!)
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) solve();         // Local vars inside solve() auto-reset every test case
    return 0;
}
```

- **Why `'\n'` over `endl`:** `endl` forces a slow flush on every print. With many outputs this can cause TLE.
- **Why read all input first:** Returning early mid-loop leaves unread integers in `cin` that corrupt Test Case #2.

### 2. Integer Limits & Silent Overflow

| Type | Max Value | Safe For |
| --- | --- | --- |
| `int` (32-bit) | $2.1 \times 10^9$ | Indices, counts, single values $\le 10^9$ (comparing only) |
| `long long` (`ll`, 64-bit) | $9.2 \times 10^{18}$ | Sums, products, capacities, or any value $> 2 \times 10^9$ |

```cpp
int a = 100000, b = 100000;
long long bad  = a * b;       // OVERFLOW! int * int overflows BEFORE assigning
long long good = 1LL * a * b; // SAFE! 1LL promotes to 64-bit first
```

### 3. Time & Space Complexity (60-Second Guide)

- **Time = Loops (CPU):** No loop $\rightarrow O(1)$ · Single or separate loops $\rightarrow O(n)$ (`2n` drops constant) · `std::sort` $\rightarrow O(n \log n)$ · Nested loop $\rightarrow O(n^2)$ · With `t` test cases $\rightarrow O(t \cdot \text{work per test})$.
- **Space = Storage (RAM):** Single variables $\rightarrow O(1)$ · `vector<int> a(n)` $\rightarrow O(n)$ (even if you loop over it in $O(n^2)$ time) · 2D `n × n` grid $\rightarrow O(n^2)$.
- **Count (`N`) vs. Value (`a[i]`):** `N` controls Time/Space · `a[i]` controls Data Type (`int` vs `long long`). Raising `a[i]` to $10^{15}$ with $N = 10^5$ does **NOT** cause TLE. It only requires `long long`!

| Constraint on `N` | Max Safe Complexity (about $10^8$ ops/sec) |
| --- | --- |
| $N \le 100$ | $O(N^3)$ or $O(N^4)$ |
| $N \le 3000$ | $O(N^2)$, since $3000^2 = 9 \times 10^6 < 10^8$ |
| $N \le 10^5$ to $2 \times 10^5$ | $O(N)$ or $O(N \log N)$, never $O(N^2)$ because $(10^5)^2 = 10^{10}$ gives TLE |
| $N \le 10^9$ | $O(\sqrt{N})$, $O(\log N)$ or $O(1)$ |

### 4. `std::vector<T>` Essentials

```cpp
vector<int> a;                // [] (size 0)
vector<int> b(n);             // [0, 0, ..., 0] (size n)
vector<int> c(n, -1);         // [-1, -1, ..., -1] (size n)
vector<int> d = {10, 20, 30}; // pre-filled

a.push_back(x); a.pop_back(); // O(1) append / remove back
a.front(); a.back(); a.size(); a.empty(); a.clear();

for (int x : b) { }           // x is a copy (editing x won't change b)
for (int &x : b) cin >> x;    // '&' reference modifies b[i] directly
```

- **4 Classic Traps:**
  1. Never index `a[0]` on an empty vector (Runtime Error or garbage).
  2. Don't mix `vector<int> a(n)` with `a.push_back(x)` (you get `n` leading zeros!).
  3. Valid indices for size `n` are `0 .. n - 1` (`a[n]` is out of bounds).
  4. `.size()` is unsigned, so cast before subtracting: `(int)a.size() - 1`.

### 5. Problem-Solving Method & 3 Day-1 Patterns

**4-Step Method to Crack Any Problem:**

1. Delete the story, keep only Input / Allowed Moves / Output.
2. Ask *"What is the smallest/simplest valid choice?"*
3. Trace the sample by hand.
4. Translate into clean code.

**Patterns:**

- **Existence Flag:** Read full input into `a`, scan with `bool found = false;`, then `found = true; break;`.
- **Longest Streak (`cur` vs `best`):** `cur` is the current run (resets to `0` on failure), `best` is the all-time high (never resets). Update `best = max(best, cur);` **inside** the match branch, or a streak at the end of the array is missed.
- **Minimum Element:** `sort(a.begin(), a.end())` puts the min at `a[0]` in $O(n \log n)$, or scan for `min_idx` in $O(n)$.

---

## Day 1 — Solved Problems & Solutions (5 / 5 AC)

| # | Problem | Pattern | Time / Space | Core Takeaway |
| --- | --- | --- | --- | --- |
| 1 | CF 1030A — In Search of an Easy Problem | Existence flag | $O(n)$ / $O(n)$, or $O(1)$ space | Check boolean polarity (`found ? "HARD" : "EASY"`) |
| 2 | CF 1878A — How Much Does Daytona Cost? | Size-1 trick + scan | $O(t \cdot n)$ / $O(n)$ | A length-1 slice `[k]` is enough; parenthesize `?:` |
| 3 | CF 1829B — Blank Space | Longest streak | $O(t \cdot n)$ / $O(n)$ | Track `cur` & `best`; close `}` after input loop |
| 4 | CF 1873B — Good Kid | `sort` + min `+1` | $O(t \cdot n \log n)$ / $O(n)$ | `+1` the smallest digit; use `ll` for products |
| 5 | UTA Fall-26 Prelim A (B) — Jason's Registration Check | Linear scan | $O(n)$ / $O(n)$ | Read `n` before `vector(n)` |

### 1. [CF 1030A — In Search of an Easy Problem](https://codeforces.com/contest/1030/problem/A)

- **Problem:** Given $n$ opinions ($1 \le n \le 100$), each `0` or `1`, print `HARD` if any opinion is `1`, else `EASY`.
- **Key Idea:** Linear scan with a `bool found` flag. It can also run in $O(1)$ space by reading each value into one `int x`.

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    bool found = false;
    for(int i = 0; i < n; i++){
        if(a[i] == 1){
            found = true;
            break;
        }
    }
    cout << (found ? "HARD\n" : "EASY\n");
    return 0;
}
```

### 2. [CF 1878A — How Much Does Daytona Cost?](https://codeforces.com/contest/1878/problem/A)

- **Problem:** $t \le 1000$ test cases. Given array `a` ($n \le 100$) and `k`, is there a contiguous subsegment where `k` is strictly the most frequent element?
- **Key Proof:** Pick the length-1 subsegment `[k]`: `k` appears once and every other value appears zero times. So the answer is `YES` if and only if `k` exists in `a`.

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    bool found = false;
    for(int i = 0; i < n; i++){
        if(a[i] == k){
            found = true;
            break;
        }
    }
    cout << (found ? "YES\n" : "NO\n");
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 3. [CF 1829B — Blank Space](https://codeforces.com/contest/1829/problem/B)

- **Problem:** $t \le 1000$ test cases. Given binary array `a` ($n \le 100$), find the longest contiguous run of `0`s.
- **Key Idea:** Keep `count` (current streak, resets on `1`) and `best` (highest streak so far).

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    int count = 0, best = 0;
    for(int i = 0; i < n; i++){
        if(a[i] == 0){
            count++;
            best = max(best, count);
        }
        else{
            count = 0;
        }
    }
    cout << best << '\n';
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 4. [CF 1873B — Good Kid](https://codeforces.com/contest/1873/problem/B)

- **Problem:** $t \le 10^4$ test cases. Given $n \le 9$ digits (0 to 9), add `1` to exactly one digit to maximize the product of all digits.
- **Key Idea:** Adding `1` to the smallest digit always gives the maximum product, zeros included.

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0; i < n; i++){
        cin >> a[i];
    }
    sort(a.begin(), a.end());
    a[0]++;
    long long product = 1;
    for(int i = 0; i < n; i++){
        product *= a[i];
    }
    cout << product << '\n';
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 5. UTA Fall-26 Prelim A (Problem B) — Jason's Registration Check

- **Problem:** Single test case ($1 \le N \le 10^5$, $1 \le a_i, X \le 10^9$). Print `YES` if `X` is in the list of `N` IDs, else `NO`.

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n);
    for(int &v : a) cin >> v;
    int x;
    cin >> x;
    bool found = false;
    for(int v : a){
        if(v == x){
            found = true;
            break;
        }
    }
    cout << (found ? "YES\n" : "NO\n");
    return 0;
}
```
