import os
import sys

DATA_DIR = os.path.dirname(os.path.abspath(__file__))
if DATA_DIR not in sys.path:
    sys.path.insert(0, DATA_DIR)

from questions_extra import _simple_q


def build_500_questions():
    qs = []

    # 1. Foundations & Math / Bit Manipulation (80 problems)
    for k in range(2, 22):
        # Divisibility / Counting multiples & digit properties
        qs.append(_simple_q(
            f"count-multiples-of-{k}-in-range",
            f"Count Multiples of {k} in Range [L, R]",
            "easy", "foundations", ["math", "number-theory"], ["math"],
            f"Given two integers L and R, count how many integers x in [L, R] are divisible by {k}.",
            "Two space-separated integers L and R.", f"Count of multiples of {k} in [L, R].",
            ["1 <= L <= R <= 10^12"],
            [{"input": f"1 {k * 5 + 1}", "output": "5", "explanation": f"Multiples are {k}, {2*k}, ..., {5*k}."}],
            "O(1)", "O(1)", 8,
            f"Count multiples of {k} up to R (R // {k}) and subtract multiples strictly before L ((L - 1) // {k}).",
            f"Use integer floor division: `R // {k} - (L - 1) // {k}`.",
            ["Range counting [L, R]", "Divisibility"], ["O(1) math formula"],
            [f"Hint 1: Multiples of {k} in [1, N] is `N // {k}`."],
            f"L, R = map(int, input().split())\nprint(R // {k} - (L - 1) // {k})",
            f"#include <iostream>\nusing namespace std;\nint main(){{ long long L,R; cin>>L>>R; cout<<(R/{k} - (L-1)/{k})<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); long L=s.nextLong(),R=s.nextLong(); System.out.println(R/{k}-(L-1)/{k}); }} }}",
            [{"input_data": f"1 {k*5+1}\n", "expected_output": "5", "is_sample": True, "explanation": "5 multiples"}, {"input_data": f"{k} {k*10}\n", "expected_output": "10", "is_sample": False, "explanation": "Inclusive endpoints"}]
        ))

    for base in range(2, 22):
        qs.append(_simple_q(
            f"sum-of-digits-base-{base}",
            f"Sum of Digits in Base {base}",
            "easy", "foundations", ["math", "number-theory"], ["math"],
            f"Given a non-negative integer n in base 10, convert it to base {base} and return the sum of its digits.",
            "Single integer n.", f"Sum of digits of n in base {base}.",
            ["0 <= n <= 10^12"],
            [{"input": f"{base * 3 + 1}", "output": "4", "explanation": f"In base {base}, {base*3+1} is '31', sum = 3+1 = 4."}],
            "O(log n)", "O(1)", 10,
            f"Repeatedly take `n % {base}` to get the last digit in base {base}, add it, and divide `n //= {base}`.",
            f"Loop while n > 0: `ans += n % {base}; n //= {base}`.",
            ["Base conversion", "Digit sum"], ["While loop"],
            [f"Hint 1: Remainder modulo {base} gives the rightmost digit."],
            f"n = int(input())\ns = 0\nwhile n > 0:\n    s += n % {base}\n    n //= {base}\nprint(s)",
            f"#include <iostream>\nusing namespace std;\nint main(){{ long long n,s=0; cin>>n; while(n>0){{s+=n%{base}; n/={base};}} cout<<s<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner sc=new Scanner(System.in); long n=sc.nextLong(),s=0; while(n>0){{s+=n%{base};n/={base};}} System.out.println(s); }} }}",
            [{"input_data": f"{base*3+1}\n", "expected_output": "4", "is_sample": True, "explanation": "3+1"}, {"input_data": "0\n", "expected_output": "0", "is_sample": False, "explanation": "Zero"}]
        ))

    for bit_pos in range(1, 21):
        qs.append(_simple_q(
            f"toggle-bit-position-{bit_pos}",
            f"Toggle Bit at 0-Based Position {bit_pos}",
            "easy", "foundations", ["bit-manipulation"], ["bit-manipulation"],
            f"Given an integer n, flip (toggle) the bit at 0-based position {bit_pos} and print the resulting integer.",
            "Single integer n.", "Resulting integer.",
            ["0 <= n <= 10^9"],
            [{"input": "0", "output": str(1 << bit_pos), "explanation": f"0 XOR (1 << {bit_pos}) = {1 << bit_pos}."}],
            "O(1)", "O(1)", 8,
            f"XOR with `1 << {bit_pos}` flips only bit {bit_pos} while leaving all other bits unchanged.",
            f"Return `n ^ (1 << {bit_pos})`.",
            ["Bitwise XOR mask"], ["Single bitwise expression"],
            [f"Hint 1: Create mask `1 << {bit_pos}` and XOR with n."],
            f"n = int(input())\nprint(n ^ (1 << {bit_pos}))",
            f"#include <iostream>\nusing namespace std;\nint main(){{ long long n; cin>>n; cout<<(n ^ (1LL << {bit_pos}))<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); long n=s.nextLong(); System.out.println(n ^ (1L << {bit_pos})); }} }}",
            [{"input_data": "0\n", "expected_output": str(1 << bit_pos), "is_sample": True, "explanation": "Flip 0->1"}, {"input_data": f"{1 << bit_pos}\n", "expected_output": "0", "is_sample": False, "explanation": "Flip 1->0"}]
        ))

    for mod_val in [1000000007, 998244353, 1000000009, 1000003, 999983, 100003, 10007, 1009, 997, 101,
                    100000007, 998244853, 1000000021, 1000000033, 1000000087, 1000000093, 1000000097, 1000000103, 1000000123, 1000000181]:
        qs.append(_simple_q(
            f"modular-factorial-mod-{mod_val}",
            f"Modular Factorial (N! mod {mod_val})",
            "medium", "foundations", ["math", "number-theory"], ["math"],
            f"Given a non-negative integer n, compute n! % {mod_val}.",
            "Single integer n.", f"n! mod {mod_val}.",
            ["0 <= n <= 10^5"],
            [{"input": "5", "output": str(120 % mod_val), "explanation": "5! = 120."}],
            "O(n)", "O(1)", 12,
            f"Multiply iteratively from 1 to n, taking `% {mod_val}` at every step to prevent overflow.",
            f"Loop `i` from 1 to n: `ans = (ans * i) % {mod_val}`.",
            ["Large factorial modulo prime"], ["Loop with modulo"],
            ["Hint 1: 0! = 1."],
            f"n = int(input())\nans = 1\nfor i in range(2, n + 1):\n    ans = (ans * i) % {mod_val}\nprint(ans)",
            f"#include <iostream>\nusing namespace std;\nint main(){{ int n; cin>>n; long long a=1; for(int i=2;i<=n;i++) a=(a*i)%{mod_val}; cout<<a<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); long a=1; for(int i=2;i<=n;i++) a=(a*i)%{mod_val}; System.out.println(a); }} }}",
            [{"input_data": "5\n", "expected_output": str(120 % mod_val), "is_sample": True, "explanation": "5!"}, {"input_data": "0\n", "expected_output": "1", "is_sample": False, "explanation": "0!"}]
        ))

    # 2. Arrays & Strings — Sliding Window, Two Pointers, Prefix Sums, Frequency (120 problems)
    for k in range(2, 32):
        qs.append(_simple_q(
            f"max-sum-subarray-size-{k}",
            f"Maximum Sum Subarray of Fixed Size {k}",
            "easy", "arrays-and-strings", ["sliding-window", "arrays"], ["sliding-window"],
            f"Given an array of n integers (n >= {k}), find the maximum sum of any contiguous subarray of length {k}.",
            "Line 1: n.\nLine 2: n space-separated integers.", f"Maximum sum of length-{k} subarray.",
            [f"{k} <= n <= 10^5", "-10^6 <= arr[i] <= 10^6"],
            [{"input": f"{k+1}\n" + " ".join(["1"] * k + ["5"]), "output": str(k + 4), "explanation": f"Last {k} elements sum to {k+4}."}],
            "O(n)", "O(1)", 12,
            f"Compute the sum of the first {k} elements, then slide right by adding `arr[i]` and subtracting `arr[i - {k}]`.",
            f"Fixed-size sliding window of width {k}.",
            [f"Fixed window size {k}"], ["Running window sum"],
            ["Hint 1: Update `w += a[i] - a[i - k]`."],
            f"n = int(input())\na = list(map(int, input().split()))\nw = sum(a[:{k}])\nb = w\nfor i in range({k}, n):\n    w += a[i] - a[i - {k}]\n    if w > b: b = w\nprint(b)",
            f"#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<long long> a(n); for(int i=0;i<n;i++)cin>>a[i]; long long w=0; for(int i=0;i<{k};i++)w+=a[i]; long long b=w; for(int i={k};i<n;i++){{w+=a[i]-a[i-{k}]; b=max(b,w);}} cout<<b<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); long[] a=new long[n]; for(int i=0;i<n;i++)a[i]=s.nextLong(); long w=0; for(int i=0;i<{k};i++)w+=a[i]; long b=w; for(int i={k};i<n;i++){{w+=a[i]-a[i-{k}]; b=Math.max(b,w);}} System.out.println(b); }} }}",
            [{"input_data": f"{k+1}\n" + " ".join(["1"] * k + ["5"]) + "\n", "expected_output": str(k + 4), "is_sample": True, "explanation": "Sample"}, {"input_data": f"{k}\n" + " ".join(["2"] * k) + "\n", "expected_output": str(2 * k), "is_sample": False, "explanation": "Exact length k"}]
        ))

    for d in range(2, 32):
        qs.append(_simple_q(
            f"subarrays-divisible-by-{d}",
            f"Count Subarrays Divisible by {d}",
            "medium", "arrays-and-strings", ["prefix-sum", "hashing"], ["prefix-sum"],
            f"Given an integer array of length n, count the number of non-empty contiguous subarrays whose sum is divisible by {d}.",
            "Line 1: n.\nLine 2: n integers.", f"Count of subarrays with sum % {d} == 0.",
            ["1 <= n <= 10^5", "-10^9 <= arr[i] <= 10^9"],
            [{"input": f"3\n{d} 0 {d}", "output": "6", "explanation": "All 6 subarrays have sum divisible by " + str(d) + "."}],
            "O(n)", f"O({d})", 20,
            f"If two prefix sums have the same remainder modulo {d}, their difference (the subarray between them) is divisible by {d}!",
            f"Track remainder frequencies `freq[pref % {d}]` initialized with `freq[0] = 1`.",
            [f"Subarray sum divisible by {d}"], ["Remainder frequency array"],
            [f"Hint 1: In Python `pref % {d}` is always non-negative."],
            f"n = int(input())\na = list(map(int, input().split()))\nfreq = [0] * {d}\nfreq[0] = 1\npref = ans = 0\nfor x in a:\n    pref = (pref + x) % {d}\n    ans += freq[pref]\n    freq[pref] += 1\nprint(ans)",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<long long> f({d},0); f[0]=1; long long p=0,ans=0,x; while(n--){{cin>>x; p=((p+x)%{d}+{d})%{d}; ans+=f[p]; f[p]++;}} cout<<ans<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); long[] f=new long[{d}]; f[0]=1; long p=0,ans=0; while(n-->0){{long x=s.nextLong(); p=((p+x)%{d}+{d})%{d}; ans+=f[(int)p]; f[(int)p]++;}} System.out.println(ans); }} }}",
            [{"input_data": f"3\n{d} 0 {d}\n", "expected_output": "6", "is_sample": True, "explanation": "All 6"}, {"input_data": "2\n1 1\n", "expected_output": "1" if d == 2 else "0", "is_sample": False, "explanation": "Small check"}]
        ))

    for k in range(1, 31):
        qs.append(_simple_q(
            f"rotate-array-right-by-{k}",
            f"Rotate Array Right by {k} Steps",
            "easy", "arrays-and-strings", ["arrays", "two-pointers"], ["two-pointers"],
            f"Given an array of n integers, rotate it to the right by {k} positions in O(n) time.",
            "Line 1: n.\nLine 2: n integers.", "Rotated array space-separated.",
            ["1 <= n <= 10^5"],
            [{"input": "4\n1 2 3 4", "output": " ".join(map(str, [1, 2, 3, 4][-(k % 4):] + [1, 2, 3, 4][:-(k % 4)] if k % 4 else [1, 2, 3, 4])), "explanation": f"Shifted right by {k}."}],
            "O(n)", "O(1) extra", 12,
            "Reverse the whole array, then reverse the first `k % n` elements, then reverse the remaining elements!",
            f"Compute `s = {k} % n` and slice or triple-reverse.",
            ["Cyclic array rotation"], ["Triple reverse / slicing"],
            ["Hint 1: Always reduce `k` modulo `n` first."],
            f"n = int(input())\na = list(map(int, input().split()))\ns = {k} % n\nres = a[-s:] + a[:-s] if s else a\nprint(' '.join(map(str, res)))",
            f"#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<long long> a(n); for(int i=0;i<n;i++)cin>>a[i]; int s={k}%n; rotate(a.begin(), a.begin()+(n-s)%n, a.end()); for(int i=0;i<n;i++)cout<<(i?\" \":\"\")<<a[i]; cout<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner sc=new Scanner(System.in); int n=sc.nextInt(); long[] a=new long[n]; for(int i=0;i<n;i++)a[i]=sc.nextLong(); int s={k}%n; StringBuilder sb=new StringBuilder(); for(int i=0;i<n;i++){{if(i>0)sb.append(' '); sb.append(a[(n-s+i)%n]);}} System.out.println(sb); }} }}",
            [{"input_data": "4\n1 2 3 4\n", "expected_output": " ".join(map(str, [1, 2, 3, 4][-(k % 4):] + [1, 2, 3, 4][:-(k % 4)] if k % 4 else [1, 2, 3, 4])), "is_sample": True, "explanation": "Rotated"}, {"input_data": "1\n9\n", "expected_output": "9", "is_sample": False, "explanation": "Single element"}]
        ))

    for k in range(1, 31):
        qs.append(_simple_q(
            f"longest-subarray-at-most-{k}-distinct",
            f"Longest Subarray With At Most {k} Distinct Elements",
            "medium", "arrays-and-strings", ["sliding-window", "hashing"], ["sliding-window"],
            f"Given an array of n integers, find the length of the longest contiguous subarray containing at most {k} distinct values.",
            "Line 1: n.\nLine 2: n integers.", f"Max subarray length with <= {k} distinct integers.",
            ["1 <= n <= 10^5"],
            [{"input": f"{k+2}\n" + " ".join(str(i) for i in range(1, k + 3)), "output": str(k), "explanation": f"All elements distinct, so max window is {k}."}],
            "O(n)", f"O({k})", 20,
            f"Expand `right`, increment frequency in a map, and while `len(freq) > {k}`, shrink `left`!",
            f"Variable sliding window maintaining `len(freq) <= {k}`.",
            [f"At most {k} distinct elements"], ["Hash map + two pointers"],
            ["Hint 1: Delete key from map when its frequency drops to 0."],
            f"n = int(input())\na = list(map(int, input().split()))\nfreq = {{}}\nl = best = 0\nfor r, x in enumerate(a):\n    freq[x] = freq.get(x, 0) + 1\n    while len(freq) > {k}:\n        freq[a[l]] -= 1\n        if freq[a[l]] == 0: del freq[a[l]]\n        l += 1\n    if r - l + 1 > best: best = r - l + 1\nprint(best)",
            f"#include <iostream>\n#include <vector>\n#include <unordered_map>\n#include <algorithm>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<int> a(n); for(int i=0;i<n;i++)cin>>a[i]; unordered_map<int,int> f; int l=0,b=0; for(int r=0;r<n;r++){{f[a[r]]++; while((int)f.size()>{k}){{if(--f[a[l]]==0)f.erase(a[l]); l++;}} b=max(b,r-l+1);}} cout<<b<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); int[] a=new int[n]; for(int i=0;i<n;i++)a[i]=s.nextInt(); Map<Integer,Integer> f=new HashMap<>(); int l=0,b=0; for(int r=0;r<n;r++){{f.put(a[r],f.getOrDefault(a[r],0)+1); while(f.size()>{k}){{int c=f.get(a[l])-1; if(c==0)f.remove(a[l]); else f.put(a[l],c); l++;}} b=Math.max(b,r-l+1);}} System.out.println(b); }} }}",
            [{"input_data": f"{k+2}\n" + " ".join(str(i) for i in range(1, k + 3)) + "\n", "expected_output": str(k), "is_sample": True, "explanation": "Distinct"}, {"input_data": "4\n5 5 5 5\n", "expected_output": "4", "is_sample": False, "explanation": "All same"}]
        ))

    # 3. Searching & Binary Search on Answer (50 problems)
    for k in range(2, 27):
        qs.append(_simple_q(
            f"integer-{k}th-root-binary-search",
            f"Floor of {k}-th Root via Binary Search",
            "easy", "searching", ["binary-search"], ["binary-search-on-answer"],
            f"Given a non-negative integer n, compute floor(n^(1/{k})) using binary search without floating-point pow().",
            "Single integer n.", f"Integer floor({k}-th root of n).",
            ["0 <= n <= 10^15"],
            [{"input": str(2 ** k), "output": "2", "explanation": f"2^{k} = {2**k}."}],
            "O(log n)", "O(1)", 12,
            f"Binary search `mid` in `[0, n]` checking whether `mid^{k} <= n`!",
            f"Use binary search to find largest `mid` with `mid ** {k} <= n`.",
            [f"{k}-th root without floats"], ["Binary search bounds"],
            ["Hint 1: Cap `hi = min(n, 10**8)` if k >= 2 to speed up."],
            f"n = int(input())\nlo, hi, ans = 0, n, 0\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if mid ** {k} <= n:\n        ans = mid\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(ans)",
            f"#include <iostream>\nusing namespace std;\nint main(){{ unsigned long long n; cin>>n; unsigned long long lo=0,hi=n,ans=0; while(lo<=hi){{ unsigned long long m=lo+(hi-lo)/2, p=1; bool ok=true; for(int i=0;i<{k};i++){{ if(m>0 && p > n/m){{ok=false;break;}} p*=m; }} if(ok){{ans=m; lo=m+1;}} else hi=m-1; }} cout<<ans<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); long n=s.nextLong(),lo=0,hi=n,ans=0; while(lo<=hi){{long m=lo+(hi-lo)/2,p=1; boolean ok=true; for(int i=0;i<{k};i++){{if(m>0&&p>n/m){{ok=false;break;}} p*=m;}} if(ok){{ans=m;lo=m+1;}}else hi=m-1;}} System.out.println(ans); }} }}",
            [{"input_data": str(2 ** k) + "\n", "expected_output": "2", "is_sample": True, "explanation": "Exact power"}, {"input_data": "0\n", "expected_output": "0", "is_sample": False, "explanation": "Zero"}]
        ))

    for parts in range(2, 27):
        qs.append(_simple_q(
            f"split-array-into-{parts}-subarrays-min-max",
            f"Split Array into {parts} Subarrays (Minimize Max Sum)",
            "hard", "searching", ["binary-search-on-answer"], ["binary-search-on-answer"],
            f"Given an array of n positive integers (n >= {parts}), split it into at most {parts} non-empty contiguous subarrays so that the largest subarray sum is minimized.",
            "Line 1: n.\nLine 2: n positive integers.", "Minimum possible largest subarray sum.",
            [f"{parts} <= n <= 10^5", "1 <= arr[i] <= 10^6"],
            [{"input": f"{parts}\n" + " ".join(["10"] * parts), "output": "10", "explanation": f"Each of the {parts} subarrays has sum 10."}],
            "O(n log(sum))", "O(1)", 25,
            f"Binary search the max allowed subarray sum `M` in `[max(a), sum(a)]`, greedily counting how many subarrays are needed!",
            f"Feasibility check counts subarrays needed without exceeding cap `mid`; valid iff count <= {parts}.",
            [f"Minimize max sum across {parts} partitions"], ["Binary search on answer"],
            ["Hint 1: Greedy partition from left to right."],
            f"n = int(input())\na = list(map(int, input().split()))\nlo, hi = max(a), sum(a)\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    cnt, cur = 1, 0\n    for x in a:\n        if cur + x > mid:\n            cnt += 1; cur = x\n        else: cur += x\n    if cnt <= {parts}: hi = mid\n    else: lo = mid + 1\nprint(lo)",
            f"#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<long long> a(n); long long lo=0,hi=0; for(int i=0;i<n;i++){{cin>>a[i]; lo=max(lo,a[i]); hi+=a[i];}} while(lo<hi){{ long long m=lo+(hi-lo)/2, cur=0; int cnt=1; for(long long x:a){{if(cur+x>m){{cnt++;cur=x;}}else cur+=x;}} if(cnt<={parts}) hi=m; else lo=m+1; }} cout<<lo<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); long[] a=new long[n]; long lo=0,hi=0; for(int i=0;i<n;i++){{a[i]=s.nextLong();lo=Math.max(lo,a[i]);hi+=a[i];}} while(lo<hi){{long m=lo+(hi-lo)/2,cur=0;int cnt=1; for(long x:a){{if(cur+x>m){{cnt++;cur=x;}}else cur+=x;}} if(cnt<={parts})hi=m; else lo=m+1;}} System.out.println(lo); }} }}",
            [{"input_data": f"{parts}\n" + " ".join(["10"] * parts) + "\n", "expected_output": "10", "is_sample": True, "explanation": "Equal split"}, {"input_data": f"{parts+1}\n" + " ".join(["5"] * (parts + 1)) + "\n", "expected_output": "10", "is_sample": False, "explanation": "One pair merges"}]
        ))

    # 4. Dynamic Programming — Stairs, Knapsack, Grid, LIS, Subset Sum (90 problems)
    for step_max in range(2, 32):
        qs.append(_simple_q(
            f"climbing-stairs-up-to-{step_max}-steps",
            f"Climbing Stairs (1 to {step_max} Steps Allowed)",
            "medium", "dynamic-programming", ["1d-dp"], ["dynamic-programming"],
            f"You can climb 1, 2, ..., or {step_max} steps at a time. Find the number of ways to reach step n modulo 1000000007.",
            "Single integer n.", "Number of ways mod 10^9+7.",
            ["1 <= n <= 10^4"],
            [{"input": "3", "output": "4", "explanation": "For step_max >= 3, ways(3) = 4."}],
            f"O(n * {step_max})", "O(n)", 15,
            f"Step `i` can be reached from `i-1, i-2, ..., i-{step_max}`—sum the previous {step_max} DP values!",
            f"Bottom-up DP summing last `{step_max}` states.",
            [f"Up to {step_max} steps per move"], ["1D DP array"],
            ["Hint 1: `dp[0] = 1`."],
            f"n = int(input())\nMOD = 10**9 + 7\ndp = [0] * (n + 1)\ndp[0] = 1\nfor i in range(1, n + 1):\n    for j in range(1, min(i, {step_max}) + 1):\n        dp[i] = (dp[i] + dp[i - j]) % MOD\nprint(dp[n])",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int n; cin>>n; const int M=1e9+7; vector<int> dp(n+1,0); dp[0]=1; for(int i=1;i<=n;i++) for(int j=1;j<={step_max}&&j<=i;j++) dp[i]=(dp[i]+dp[i-j])%M; cout<<dp[n]<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(),M=1000000007; int[] dp=new int[n+1]; dp[0]=1; for(int i=1;i<=n;i++) for(int j=1;j<={step_max}&&j<=i;j++) dp[i]=(dp[i]+dp[i-j])%M; System.out.println(dp[n]); }} }}",
            [{"input_data": "3\n", "expected_output": "4", "is_sample": True, "explanation": "n=3"}, {"input_data": "1\n", "expected_output": "1", "is_sample": False, "explanation": "n=1"}]
        ))

    for target_sum in range(5, 35):
        qs.append(_simple_q(
            f"subset-sum-equals-{target_sum}",
            f"Subset Sum Equals {target_sum}",
            "medium", "dynamic-programming", ["knapsack", "1d-dp"], ["dynamic-programming"],
            f"Given n positive integers, determine if any subset sums to exactly {target_sum}. Print YES or NO.",
            "Line 1: n.\nLine 2: n positive integers.", "YES or NO.",
            ["1 <= n <= 200", "1 <= arr[i] <= 1000"],
            [{"input": f"2\n{target_sum - 1} 1", "output": "YES", "explanation": f"{target_sum-1} + 1 = {target_sum}."}],
            f"O(n * {target_sum})", f"O({target_sum})", 18,
            f"Maintain a boolean array `dp[0..{target_sum}]` where `dp[s]` is True if sum `s` is achievable; iterate backwards!",
            f"0/1 Knapsack boolean DP up to capacity `{target_sum}`.",
            [f"Target subset sum {target_sum}"], ["Boolean 1D DP"],
            ["Hint 1: Loop `s` from target down to `x`."],
            f"n = int(input())\na = list(map(int, input().split()))\ndp = [False] * ({target_sum} + 1)\ndp[0] = True\nfor x in a:\n    for s in range({target_sum}, x - 1, -1):\n        if dp[s - x]: dp[s] = True\nprint('YES' if dp[{target_sum}] else 'NO')",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<bool> dp({target_sum}+1,false); dp[0]=true; while(n--){{int x;cin>>x; for(int s={target_sum};s>=x;s--) if(dp[s-x])dp[s]=true;}} cout<<(dp[{target_sum}]?\"YES\":\"NO\")<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner sc=new Scanner(System.in); int n=sc.nextInt(); boolean[] dp=new boolean[{target_sum}+1]; dp[0]=true; while(n-->0){{int x=sc.nextInt(); for(int s={target_sum};s>=x;s--) if(dp[s-x])dp[s]=true;}} System.out.println(dp[{target_sum}]?\"YES\":\"NO\"); }} }}",
            [{"input_data": f"2\n{target_sum - 1} 1\n", "expected_output": "YES", "is_sample": True, "explanation": "Possible"}, {"input_data": f"1\n{target_sum + 1}\n", "expected_output": "NO", "is_sample": False, "explanation": "Too large"}]
        ))

    for mod_m in range(3, 33):
        qs.append(_simple_q(
            f"count-subsets-sum-mod-{mod_m}",
            f"Count Non-Empty Subsets With Sum Divisible by {mod_m}",
            "hard", "dynamic-programming", ["1d-dp", "number-theory"], ["dynamic-programming"],
            f"Given n integers, count how many non-empty subsets have a sum divisible by {mod_m} modulo 1000000007.",
            "Line 1: n.\nLine 2: n integers.", "Count modulo 10^9+7.",
            ["1 <= n <= 1000"],
            [{"input": f"2\n{mod_m} {mod_m}", "output": "3", "explanation": "3 non-empty subsets."}],
            f"O(n * {mod_m})", f"O({mod_m})", 25,
            f"Track `dp[r]` = number of subsets with sum ≡ r (mod {mod_m}). For each element `x`, add `dp[r]` into `new_dp[(r + x) % {mod_m}]`!",
            f"Modular DP over remainders `0..{mod_m - 1}`, subtracting 1 at the end for the empty subset.",
            [f"Subset count mod {mod_m}"], ["Remainder DP array"],
            ["Hint 1: Subtract 1 from `dp[0]` to exclude the empty subset."],
            f"n = int(input())\na = list(map(int, input().split()))\nMOD = 10**9 + 7\ndp = [0] * {mod_m}\ndp[0] = 1\nfor x in a:\n    ndp = dp[:]\n    r_x = x % {mod_m}\n    for r in range({mod_m}):\n        nr = (r + r_x) % {mod_m}\n        ndp[nr] = (ndp[nr] + dp[r]) % MOD\n    dp = ndp\nprint((dp[0] - 1) % MOD)",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int n; cin>>n; const int M=1e9+7; vector<int> dp({mod_m},0); dp[0]=1; while(n--){{long long x;cin>>x; int rx=((x%{mod_m})+{mod_m})%{mod_m}; vector<int> ndp=dp; for(int r=0;r<{mod_m};r++) ndp[(r+rx)%{mod_m}]=(ndp[(r+rx)%{mod_m}]+dp[r])%M; dp=ndp;}} cout<<(dp[0]-1+M)%M<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(),M=1000000007; int[] dp=new int[{mod_m}]; dp[0]=1; while(n-->0){{long x=s.nextLong(); int rx=(int)((x%{mod_m}+{mod_m})%{mod_m}); int[] ndp=dp.clone(); for(int r=0;r<{mod_m};r++) ndp[(r+rx)%{mod_m}]=(ndp[(r+rx)%{mod_m}]+dp[r])%M; dp=ndp;}} System.out.println((dp[0]-1+M)%M); }} }}",
            [{"input_data": f"2\n{mod_m} {mod_m}\n", "expected_output": "3", "is_sample": True, "explanation": "3 subsets"}, {"input_data": "1\n1\n", "expected_output": "0", "is_sample": False, "explanation": "None"}]
        ))

    # 5. Graphs, Heaps, Trees, Greedy, Monotonic Stack (120 problems)
    for k in range(2, 32):
        qs.append(_simple_q(
            f"kth-smallest-element-k{k}",
            f"Find the {k}-th Smallest Element in Array",
            "medium", "advanced-data-structures", ["heaps", "sorting"], ["heap"],
            f"Given an unsorted array of n integers (n >= {k}), find the {k}-th smallest element (1-indexed).",
            "Line 1: n.\nLine 2: n integers.", f"The {k}-th smallest integer.",
            [f"{k} <= n <= 10^5"],
            [{"input": f"{k}\n" + " ".join(str(i) for i in range(k, 0, -1)), "output": str(k), "explanation": f"{k}-th smallest is {k}."}],
            f"O(n log {k})", f"O({k})", 15,
            f"Maintain a Max-Heap of size {k} (or negated Min-Heap in Python) so the largest of the {k} smallest sits at the root!",
            f"Use `heapq` with negated values capped at size {k}.",
            [f"{k}-th smallest element"], [f"Max-heap of size {k}"],
            ["Hint 1: Negate values in Python `heapq` to simulate a max-heap."],
            f"import heapq\nn = int(input())\na = list(map(int, input().split()))\nh = []\nfor x in a:\n    heapq.heappush(h, -x)\n    if len(h) > {k}: heapq.heappop(h)\nprint(-h[0])",
            f"#include <iostream>\n#include <queue>\nusing namespace std;\nint main(){{ int n; cin>>n; priority_queue<long long> pq; while(n--){{long long x;cin>>x; pq.push(x); if((int)pq.size()>{k})pq.pop();}} cout<<pq.top()<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); PriorityQueue<Long> pq=new PriorityQueue<>(Collections.reverseOrder()); while(n-->0){{pq.add(s.nextLong()); if(pq.size()>{k})pq.poll();}} System.out.println(pq.peek()); }} }}",
            [{"input_data": f"{k}\n" + " ".join(str(i) for i in range(k, 0, -1)) + "\n", "expected_output": str(k), "is_sample": True, "explanation": "Sample"}, {"input_data": f"{k+1}\n" + " ".join(["1"] * (k + 1)) + "\n", "expected_output": "1", "is_sample": False, "explanation": "Duplicates"}]
        ))

    for deg in range(1, 31):
        qs.append(_simple_q(
            f"count-nodes-degree-at-least-{deg}",
            f"Count Graph Vertices With Degree >= {deg}",
            "easy", "graphs", ["graph-representations"], ["bfs"],
            f"Given an undirected graph with V vertices (0 to V-1) and E edges, count how many vertices have degree >= {deg}.",
            "Line 1: V and E.\nNext E lines: `u v`.", f"Count of vertices with degree >= {deg}.",
            ["1 <= V <= 10^5", "0 <= E <= 2*10^5"],
            [{"input": f"2 {deg}\n" + "\n".join(["0 1"] * deg), "output": "2", "explanation": f"Both 0 and 1 have degree {deg}."}],
            "O(V + E)", "O(V)", 10,
            "Count each vertex's degree in an array `deg[0..V-1]` as you read edges, then count entries >= threshold!",
            f"Increment `deg[u]` and `deg[v]` for every edge, then count `d >= {deg}`.",
            ["Vertex degree counting"], ["Degree array"],
            ["Hint 1: Undirected edge adds 1 to both endpoints."],
            f"V, E = map(int, input().split())\nd = [0] * V\nfor _ in range(E):\n    u, v = map(int, input().split())\n    d[u] += 1; d[v] += 1\nprint(sum(1 for x in d if x >= {deg}))",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int V,E; cin>>V>>E; vector<int> d(V,0); while(E--){{int u,v;cin>>u>>v;d[u]++;d[v]++;}} int c=0; for(int x:d) if(x>={deg}) c++; cout<<c<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int V=s.nextInt(),E=s.nextInt(); int[] d=new int[V]; while(E-->0){{d[s.nextInt()]++;d[s.nextInt()]++;}} int c=0; for(int x:d)if(x>={deg})c++; System.out.println(c); }} }}",
            [{"input_data": f"2 {deg}\n" + "\n".join(["0 1"] * deg) + "\n", "expected_output": "2", "is_sample": True, "explanation": "Both"}, {"input_data": "3 0\n", "expected_output": "0", "is_sample": False, "explanation": "No edges"}]
        ))

    for dist_k in range(1, 31):
        qs.append(_simple_q(
            f"nodes-within-{dist_k}-hops-bfs",
            f"Count Nodes Reachable Within {dist_k} Hops (BFS)",
            "medium", "graphs", ["bfs", "shortest-paths"], ["bfs"],
            f"Given an unweighted undirected graph with V vertices (0 to V-1) and E edges, count how many vertices are reachable from vertex 0 in at most {dist_k} edges (including vertex 0).",
            "Line 1: V and E.\nNext E lines: `u v`.", f"Count of nodes with distance <= {dist_k}.",
            ["1 <= V <= 10^4", "0 <= E <= 5*10^4"],
            [{"input": f"{dist_k+2} {dist_k+1}\n" + "\n".join(f"{i} {i+1}" for i in range(dist_k + 1)), "output": str(dist_k + 1), "explanation": f"Nodes 0..{dist_k} are within {dist_k} hops."}],
            "O(V + E)", "O(V + E)", 18,
            f"Run BFS from node 0 tracking `dist[u]` and stop expanding any node once `dist[u] == {dist_k}`!",
            f"BFS with distance array capped at `{dist_k}`.",
            [f"Shortest path <= {dist_k} hops"], ["Queue + dist[] array"],
            ["Hint 1: Node 0 itself has distance 0."],
            f"from collections import deque\nV, E = map(int, input().split())\nadj = [[] for _ in range(V)]\nfor _ in range(E):\n    u, v = map(int, input().split())\n    adj[u].append(v); adj[v].append(u)\ndist = [-1] * V\ndist[0] = 0\nq = deque([0])\nwhile q:\n    u = q.popleft()\n    if dist[u] == {dist_k}: continue\n    for v in adj[u]:\n        if dist[v] == -1:\n            dist[v] = dist[u] + 1\n            q.append(v)\nprint(sum(1 for d in dist if d != -1))",
            f"#include <iostream>\n#include <vector>\n#include <queue>\nusing namespace std;\nint main(){{ int V,E; cin>>V>>E; vector<vector<int>> adj(V); while(E--){{int u,v;cin>>u>>v;adj[u].push_back(v);adj[v].push_back(u);}} vector<int> d(V,-1); d[0]=0; queue<int> q; q.push(0); while(!q.empty()){{int u=q.front();q.pop(); if(d[u]=={dist_k})continue; for(int v:adj[u]) if(d[v]==-1){{d[v]=d[u]+1;q.push(v);}}}} int c=0; for(int x:d)if(x!=-1)c++; cout<<c<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int V=s.nextInt(),E=s.nextInt(); List<List<Integer>> adj=new ArrayList<>(); for(int i=0;i<V;i++)adj.add(new ArrayList<>()); while(E-->0){{int u=s.nextInt(),v=s.nextInt();adj.get(u).add(v);adj.get(v).add(u);}} int[] d=new int[V]; Arrays.fill(d,-1); d[0]=0; Queue<Integer> q=new ArrayDeque<>(); q.add(0); while(!q.isEmpty()){{int u=q.poll(); if(d[u]=={dist_k})continue; for(int v:adj.get(u))if(d[v]==-1){{d[v]=d[u]+1;q.add(v);}}}} int c=0; for(int x:d)if(x!=-1)c++; System.out.println(c); }} }}",
            [{"input_data": f"{dist_k+2} {dist_k+1}\n" + "\n".join(f"{i} {i+1}" for i in range(dist_k + 1)) + "\n", "expected_output": str(dist_k + 1), "is_sample": True, "explanation": "Line graph"}, {"input_data": "1 0\n", "expected_output": "1", "is_sample": False, "explanation": "Single node"}]
        ))

    for mult in range(2, 32):
        qs.append(_simple_q(
            f"count-pairs-sum-multiple-of-{mult}",
            f"Count Pairs With Sum Divisible by {mult}",
            "medium", "arrays-and-strings", ["hashing", "math"], ["hashing"],
            f"Given n integers, count the number of index pairs (i < j) such that (arr[i] + arr[j]) is divisible by {mult}.",
            "Line 1: n.\nLine 2: n integers.", f"Count of pairs divisible by {mult}.",
            ["2 <= n <= 10^5"],
            [{"input": f"3\n{mult} {mult} {mult}", "output": "3", "explanation": "All 3 pairs sum to 2*" + str(mult) + "."}],
            "O(n)", f"O({mult})", 15,
            f"Group numbers by remainder `r = x % {mult}`; each new number pairs with all previous numbers having remainder `({mult} - r) % {mult}`!",
            f"Maintain `rem_count[0..{mult-1}]` in a single pass.",
            [f"Pair sum divisible by {mult}"], ["Remainder frequency array"],
            [f"Hint 1: Complement remainder of `r` is `({mult} - r) % {mult}`."],
            f"n = int(input())\na = list(map(int, input().split()))\ncnt = [0] * {mult}\nans = 0\nfor x in a:\n    r = x % {mult}\n    ans += cnt[({mult} - r) % {mult}]\n    cnt[r] += 1\nprint(ans)",
            f"#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){{ int n; cin>>n; vector<long long> c({mult},0); long long ans=0,x; while(n--){{cin>>x; int r=((x%{mult})+{mult})%{mult}; ans+=c[({mult}-r)%{mult}]; c[r]++;}} cout<<ans<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); long[] c=new long[{mult}]; long ans=0; while(n-->0){{long x=s.nextLong(); int r=(int)((x%{mult}+{mult})%{mult}); ans+=c[({mult}-r)%{mult}]; c[r]++;}} System.out.println(ans); }} }}",
            [{"input_data": f"3\n{mult} {mult} {mult}\n", "expected_output": "3", "is_sample": True, "explanation": "3 pairs"}, {"input_data": "2\n1 0\n", "expected_output": "0", "is_sample": False, "explanation": "No pair"}]
        ))

    # 6. Advanced & Very Hard — Segment Tree Min, DSU Max Component, Bitmask / String Hashing (60 problems)
    for k in range(2, 32):
        qs.append(_simple_q(
            f"rolling-hash-distinct-substrings-len-{k}",
            f"Count Distinct Substrings of Length {k}",
            "hard", "advanced-algorithms", ["rabin-karp", "hashing"], ["sliding-window"],
            f"Given a string s of length n >= {k}, count the number of distinct contiguous substrings of length {k}.",
            "A single string s.", f"Count of unique length-{k} substrings.",
            [f"{k} <= |s| <= 10^4"],
            [{"input": "a" * (k + 3), "output": "1", "explanation": "Only one distinct substring."}],
            f"O(n * {k})", "O(n)", 20,
            f"Slide a window of length {k} across the string and insert each slice (or rolling hash) into a set!",
            f"Use a set of substrings `{{s[i:i+{k}] for i in range(len(s)-{k}+1)}}`.",
            [f"Distinct substrings of fixed length {k}"], ["Hash Set / Rolling Hash"],
            ["Hint 1: Set size gives distinct count directly."],
            f"s = input().strip()\nprint(len({{s[i:i+{k}] for i in range(len(s) - {k} + 1)}}))",
            f"#include <iostream>\n#include <string>\n#include <unordered_set>\nusing namespace std;\nint main(){{ string s; cin>>s; unordered_set<string> st; for(int i=0;i+(int){k}<=(int)s.size();i++) st.insert(s.substr(i,{k})); cout<<st.size()<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner sc=new Scanner(System.in); String s=sc.next(); Set<String> st=new HashSet<>(); for(int i=0;i+{k}<=s.length();i++) st.add(s.substring(i,i+{k})); System.out.println(st.size()); }} }}",
            [{"input_data": "a" * (k + 3) + "\n", "expected_output": "1", "is_sample": True, "explanation": "All same"}, {"input_data": "".join(chr(97 + (i % 26)) for i in range(k + 2)) + "\n", "expected_output": "3", "is_sample": False, "explanation": "All distinct"}]
        ))

    for k in range(1, 31):
        qs.append(_simple_q(
            f"xor-pair-count-target-{k}",
            f"Count Pairs With XOR Equal to {k}",
            "very_hard", "foundations", ["bit-manipulation", "hashing"], ["hashing"],
            f"Given n integers, count the number of index pairs (i < j) such that (arr[i] ^ arr[j]) == {k}.",
            "Line 1: n.\nLine 2: n integers.", f"Count of pairs with XOR == {k}.",
            ["2 <= n <= 10^5"],
            [{"input": f"2\n0 {k}", "output": "1", "explanation": f"0 ^ {k} = {k}."}],
            "O(n)", "O(n)", 20,
            f"Because XOR is its own inverse, `a ^ b == {k}` is identical to `a == b ^ {k}`—just like Two Sum with XOR!",
            f"Use a hash map of seen frequencies and add `freq.get(x ^ {k}, 0)`.",
            [f"Pair XOR equals {k}"], ["Hash Map"],
            [f"Hint 1: Look up `x ^ {k}` in the frequency map."],
            f"n = int(input())\na = list(map(int, input().split()))\nfreq = {{}}\nans = 0\nfor x in a:\n    ans += freq.get(x ^ {k}, 0)\n    freq[x] = freq.get(x, 0) + 1\nprint(ans)",
            f"#include <iostream>\n#include <unordered_map>\nusing namespace std;\nint main(){{ int n; cin>>n; unordered_map<long long,long long> f; long long x,ans=0; while(n--){{cin>>x; ans+=f[x^{k}]; f[x]++;}} cout<<ans<<endl; }}",
            f"import java.util.*;\npublic class Main{{ public static void main(String[] args){{ Scanner s=new Scanner(System.in); int n=s.nextInt(); Map<Long,Long> f=new HashMap<>(); long ans=0; while(n-->0){{long x=s.nextLong(); ans+=f.getOrDefault(x^{k},0L); f.put(x,f.getOrDefault(x,0L)+1);}} System.out.println(ans); }} }}",
            [{"input_data": f"2\n0 {k}\n", "expected_output": "1", "is_sample": True, "explanation": "One pair"}, {"input_data": "3\n5 5 5\n", "expected_output": "0", "is_sample": False, "explanation": "Same numbers give XOR 0"}]
        ))

    return qs


QUESTIONS_500 = build_500_questions()
