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
