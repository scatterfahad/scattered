## Day 1 — C++ CP Bridge, Big-O & `std::vector`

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

- **Why `'\n'` over `endl`:** `endl` forces a slow OS flush on every print — on $10^4$–$10^5$ outputs it causes TLE.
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
- **Space = Storage (RAM):** Single variables $\rightarrow O(1)$ · `vector<int> a(n)` $\rightarrow O(n)$ (even if looped over in $O(n^2)$!) · 2D `n × n` grid $\rightarrow O(n^2)$.
- **Count (`N`) vs. Value (`a[i]`):** **`N`** controls Time/Space · **`a[i]`** controls Data Type (`int` vs `long long`). Raising `a[i]` to $10^{15}$ with $N = 10^5$ does **NOT** cause TLE — only requires `long long`!

| Constraint on `N` | Max Safe Complexity (about $10^8$ ops/sec) |
| --- | --- |
| $N \le 100$ | $O(N^3)$ or $O(N^4)$ |
| $N \le 3000$ | $O(N^2)$ ($3000^2 = 9 \times 10^6 < 10^8$) |
| $N \le 10^5$ – $2 \times 10^5$ | $O(N)$ or $O(N \log N)$ (never $O(N^2)$: $(10^5)^2 = 10^{10} \rightarrow$ TLE!) |
| $N \le 10^9$ | $O(\log N)$ or $O(1)$ |

### 4. `std::vector<T>` Essentials

```cpp
vector<int> a;                // [] (size 0)
vector<int> b(n);             // [0, 0, ..., 0] (size n)
vector<int> c(n, -1);         // [-1, -1, ..., -1] (size n)
vector<int> d = {10, 20, 30}; // pre-filled

a.push_back(x); a.pop_back(); // O(1) append / remove back
a.front(); a.back(); a.size(); a.empty(); a.clear();

for (int x : b) { }           // read-only copy (editing x won't change b)
for (int &x : b) cin >> x;    // '&' reference modifies b[i] directly
```

- **4 Classic Traps:**
    1. Never index `a[0]` on an empty vector (instant Runtime Error).
    2. Never mix `vector<int> a(n)` with `a.push_back(x)` (creates `n` leading zeros!).
    3. Valid indices for size `n` are `0 .. n - 1` (`a[n]` is out of bounds).
    4. `.size()` is unsigned — always cast `(int)a.size() - 1` before subtracting.

### 5. Problem-Solving Method & 3 Day-1 Patterns

**4-Step Method to Crack Any Problem:** (1) Delete the story, keep only Input / Allowed Moves / Output → (2) Ask *"What is the smallest/simplest valid choice?"* → (3) Trace the sample by hand → (4) Translate into clean code.

- **Pattern 1 — Existence Flag:** Read full input into `a`, scan with `bool found = false;` → `found = true; break;`.
- **Pattern 2 — Longest Streak (`cur` vs `best`):** Think of a video game: `cur` = current run score (resets to `0` on failure), `best` = all-time high score (never resets). `best = max(best, cur);` is identical to `if (cur > best) best = cur;` — always update **inside** the match branch (updating only inside `else` fails when the streak reaches the end of the array!).
- **Pattern 3 — Minimum Element:** `sort(a.begin(), a.end())` puts min at `a[0]` in $O(n \log n)$, or scan `min_idx` in $O(n)$.

---

## Day 1 — Solved Problems & Solutions (5 / 5 AC)

| # | Problem | Pattern | Complexity | Core Takeaway |
| --- | --- | --- | --- | --- |
| 1 | CF 1030A — In Search of an Easy Problem | Existence flag | $O(n)$ / $O(n)$ (or $O(1)$) | Verify boolean polarity (`found ? "HARD" : "EASY"`) |
| 2 | CF 1878A — How Much Does Daytona Cost? | Size-1 trick + scan | $O(t \cdot n)$ / $O(n)$ | Length-1 slice `[k]` proves existence $\iff$ `YES`; parenthesize `?:` |
| 3 | CF 1829B — Blank Space | Longest streak | $O(t \cdot n)$ / $O(n)$ | Track `cur` & `best`; close `}` after input loop |
| 4 | CF 1873B — Good Kid | `sort`  • min `+1` | $O(t \cdot n \log n)$ / $O(n)$ | `+1` smallest digit; `sort` is $O(n \log n)$; use `ll` for products |
| 5 | UTA Fall-26 Prelim A (B) — Jason's Registration Check | Linear scan | $O(n)$ / $O(n)$ | Read `cin >> n;` before `vector(n)`; 7/7 tests ($N=10^5$ in 93ms) |

### 
[CF1030A](https://codeforces.com/contest/1030/problem/A)
1. CF 1030A — In Search of an Easy Problem
- **Problem:** Given $n$ ($1 \le n \le 100$) opinions in $\lbrace 0, 1 \rbrace$, print `HARD` if any opinion is `1`, else `EASY`.
- **Key Idea:** Linear scan with a `bool found` flag. (Bonus: can run in $O(1)$ space by reading each value into a single `int x` without storing a vector.)
- **Your AC Code** (`CF Solves/1_1030A.cpp`) — *Contest-ready tip: add Fast I/O & strict uppercase `"HARD\n"` / `"EASY\n"` for Toph/UTA.*

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
    int n;
    cin >> n;
    vector<int> a(n);
    for(int i = 0 ; i<n; i++){
        cin>> a[i];
    }
    bool found = false;
    for(int i = 0; i<n; i++){
        if(a[i] == 1){
            found = true;
            break;
        }
    }
    cout << (found ? "Hard\n":"Easy\n");
    return 0;
}
```

### 
[CF1878A](https://codeforces.com/contest/1878/problem/A)
2. CF 1878A — How Much Does Daytona Cost?
- **Problem:** $t \le 1000$ test cases; given array `a` ($n \le 100$) and `k`, does any contiguous subsegment have `k` strictly more frequent than every other element?
- **Key Proof:** Pick the length-1 subsegment `[k]`: `k` appears `1` time and every other value appears `0` times (`1 > 0`). Thus answer is `YES` iff `k` exists anywhere in `a`.
- **Your AC Code** (`CF Solves/2_1878A.cpp`) — *Contest-ready tip: add Fast I/O & uppercase `"YES\n"`.*

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n ,k;
    cin >> n >> k;
    vector <int> a(n);
    for (int i = 0; i<n; i++){
        cin>> a[i];
    }
    bool found = false;
    for(int i = 0; i<n; i++){
        if ( a [i] == k){
            found = true;
            break;
        }
    }
    cout<< ( found ? "Yes\n":"NO\n");
}
int main(){
    int t;
    cin>> t;
    while (t--){
        solve();
    }
    return 0;
}
```

### 
[CF1829B](https://codeforces.com/contest/1829/problem/B)
3. CF 1829B — Blank Space
- **Problem:** $t \le 1000$ test cases; given binary array `a` ($n \le 100$), find the longest contiguous run of `0`s.
- **Key Idea:** Keep `count` (current streak, resets on `1`) and `best` (high score, updated every `0` with `best = max(best, count)`).
- **Your AC Code** (`CF Solves/3_1829B.cpp`) — *Contest-ready tip: replace `endl` with `'\n'`.*

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin>>n;
    vector <int> a(n);
    for(int i = 0; i<n; i++){
        cin >> a[i];
    }
    int count = 0 , best = 0;
    for(int i = 0; i<n; i++){
        if(a[i] == 0){
            count ++;
            best = max(best,count);
        }
        else
        count = 0;
    }

    cout << best<<endl;
}
int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin>>t;
    while(t--){
        solve();
    }
    return 0;
}
```

### 
[CF1873B](https://codeforces.com/contest/1873/problem/B)
4. CF 1873B — Good Kid
- **Problem:** $t \le 10^4$ test cases; given $n \le 9$ digits ($0 \le a_i \le 9$), add `+1` to exactly one digit to maximize the product of all digits.
- **Key Idea:** Adding `+1` to the smallest digit always maximizes the product (and handles `0`s automatically; if 2+ zeros exist, product is always `0`). Max product here is $10 \times 9^8 \approx 4.3 \times 10^8$ (fits `int`, but `long long` is safer in general!).
- **Your AC Code** (`CF Solves/4_1873B.cpp`) — *Contest-ready tip: use `long long product = 1;` and `'\n'` instead of `endl`.*

```cpp
#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    vector <int> a(n);
    for(int i = 0; i<n; i++){
        cin >> a[i];
    }
    sort(a.begin(),a.end());
    a[0]++;
    int product = 1;
    for(int i = 0; i<n; i++){
        product *= a[i];
    }
    cout << product << endl;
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

### 

1. UTA Fall-26 Prelim A (Problem B) — Jason's Registration Check
- **Problem:** Single test case (`1 ≤ N ≤ 10⁵`, `1 ≤ aᵢ, X ≤ 10⁹`). Print `YES` if `X` exists in the list of `N` IDs, else `NO`.
- **Verification:** Passed 7/7 tests (`Sample`, `N=1` min/max, duplicates, first/last index, and `N=100,000` stress test in **93 ms**) with **0 compiler warnings**.
- **Your Verified Code** (`contests/fall-26-prelim-a/B.cpp`):

```cpp
#include<bits/stdc++.h>
using namespace std;
int main(){
	ios::sync_with_stdio(false);
	cin.tie(nullptr);
	int n;
	cin>>n;
	vector <int> X(n);
	for(int i = 0; i<n; i++){
		cin>>X[i];
	}
	int N;
	cin>>N;
	bool found = false;
	for(int i = 0; i<n; i++){
		if(X[i]==N){
			found = true;
			break;
		}
	}
	cout<<(found ? "YES\n" : "NO\n");
	return 0;
}
```

---

## Day 1 Personal Watchlist (Bugs Eliminated)

<aside>
⚠️

1. **Fast I/O Argument:** Always write `ios::sync_with_stdio(false);` — empty `()` defaults to `true` (sync stays ON!).
2. **Ternary Precedence:** Always wrap ternary inside `cout` in parentheses: `cout << (found ? "YES\n" : "NO\n");` (without `(...)`, `<<` prints `1`/`0`).
3. **Output Discipline:** Always use `'\n'` (never `endl`) and exact uppercase (`"YES\n"`, `"NO\n"`, `"HARD\n"`).
4. **Input Order & Scope:** Always read `cin >> n;` **before** `vector<int> a(n);`, close `}` right after the input loop, and never `return`/`break` mid-read in multi-test-case problems.
5. **Boolean Polarity:** Dry-run `n = 1` in your head to verify `true`/`false` prints the right word.
</aside>

---
