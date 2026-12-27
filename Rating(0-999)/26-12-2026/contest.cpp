#include<bits/stdc++.h>
using namespace std;
void solve(){
    int n;
    cin >> n;
    string s;
    cin >> s;

    int count = 0;
    int operat = 0;
    for(int i = 0; i<n; i++){
        if(s[i] == 'R'){
            count++;
        }
        else{
            operat += (count + 1)/2;
            count = 0;

        }
    }
    operat += (count+1)/2;
    cout<<n-operat<<endl;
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