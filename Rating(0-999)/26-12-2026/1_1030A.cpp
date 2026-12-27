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
