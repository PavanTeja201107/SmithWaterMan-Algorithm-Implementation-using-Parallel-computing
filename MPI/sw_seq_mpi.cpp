#include <iostream>
#include <vector>
#include <algorithm>
#include <chrono>
#include <fstream>
#include <jsoncpp/json/json.h>  // sudo apt install libjsoncpp-dev
using namespace std;
using namespace std::chrono;

const int GAP = -2;
const int MATCH = 2;
const int MISMATCH = -1;

int score(char a, char b) { return (a == b) ? MATCH : MISMATCH; }

void smithWaterman(const string& seqA, const string& seqB, int& maxScore) {
    int m = seqA.size(), n = seqB.size();
    vector<vector<int>> H(m + 1, vector<int>(n + 1, 0));

    maxScore = 0;
    int mi = 0, mj = 0;

    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            int match = H[i - 1][j - 1] + score(seqA[i - 1], seqB[j - 1]);
            int del = H[i - 1][j] + GAP;
            int ins = H[i][j - 1] + GAP;
            H[i][j] = max({0, match, del, ins});
            if (H[i][j] > maxScore) {
                maxScore = H[i][j];
                mi = i; mj = j;
            }
        }
    }

    // Save matrix
    ofstream f("matrix_seq_mpi.csv");
    for (int i = 0; i <= m; i++) {
        for (int j = 0; j <= n; j++) {
            f << H[i][j];
            if (j != n) f << ",";
        }
        f << "\n";
    }
    f.close();
    cout << "Matrix saved as matrix_seq_mpi.csv\n";

    // Traceback alignment
    string a = "", b = "";
    int i = mi, j = mj;
    while (i > 0 && j > 0 && H[i][j] > 0) {
        if (H[i][j] == H[i - 1][j - 1] + score(seqA[i - 1], seqB[j - 1])) {
            a = seqA[i - 1] + a;
            b = seqB[j - 1] + b;
            i--; j--;
        } else if (H[i][j] == H[i - 1][j] + GAP) {
            a = seqA[i - 1] + a;
            b = '-' + b;
            i--;
        } else {
            a = '-' + a;
            b = seqB[j - 1] + b;
            j--;
        }
    }

    cout << "Sequential Max Score: " << maxScore << "\n";
    cout << "Alignment:\nA: " << a << "\nB: " << b << "\n";
}

int main() {
    string seqA, seqB;
    cout << "Enter first sequence: ";
    cin >> seqA;
    cout << "Enter second sequence: ";
    cin >> seqB;

    cout << "\nRunning Sequential Smith–Waterman\n";
    cout << "Sequence1 length: " << seqA.length()
         << ", Sequence2 length: " << seqB.length() << "\n";

    int maxScore = 0;

    auto start = high_resolution_clock::now();
    smithWaterman(seqA, seqB, maxScore);
    auto end = high_resolution_clock::now();

    auto duration_us = duration_cast<microseconds>(end - start).count();
    double duration_ms = duration_us / 1000.0;

    cout << "Execution Time: " << duration_us << " µs (" << duration_ms << " ms)\n";

    // Create and save summary JSON (for MPI version to update later)
    Json::Value root;
    root["Sequence1"] = seqA;
    root["Sequence2"] = seqB;
    root["Match_Score"] = MATCH;
    root["Mismatch_Penalty"] = MISMATCH;
    root["Gap_Penalty"] = GAP;
    root["Sequential_ms"] = duration_ms;

    ofstream jsonOut("summary_mpi.json");
    jsonOut << root;
    jsonOut.close();

    cout << "Summary initialized in summary_mpi.json\n";
    return 0;
}
// Compile both programs:                                                                                                                                                                                                                                                                # Compile sequential version
// g++ -O2 sw_seq_mpi.cpp -ljsoncpp -o sw_seq_mpi

// Run Sequential version
// ./sw_seq_mpi
