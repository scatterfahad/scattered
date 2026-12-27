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