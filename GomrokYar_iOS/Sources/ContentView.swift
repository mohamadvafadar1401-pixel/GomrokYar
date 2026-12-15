import SwiftUI

struct ContentView: View {
    var body: some View {
        GomrokYarWebView()
            .ignoresSafeArea(edges: [.bottom])
            .background(Color(red: 0.07, green: 0.15, blue: 0.14))
    }
}
