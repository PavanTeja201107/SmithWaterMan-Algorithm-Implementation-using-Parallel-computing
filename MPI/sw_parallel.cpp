#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <fstream>
#include <mpi.h>
#include <chrono>
#include <jsoncpp/json/json.h>
using namespace std;
using namespace std::chrono;

#define GAP_PENALTY -2
#define MATCH_SCORE 2
#define MISMATCH_SCORE -1

int getScore(char a, char b) { return (a == b) ? MATCH_SCORE : MISMATCH_SCORE; }

struct AlignmentResult {
    int score;
};

AlignmentResult smithWatermanParallel(const string& seqA, const string& seqB, int rank, int size) {
    int m = seqA.length(), n = seqB.length();

    int block = n / size;
    int rem = n % size;
    int localCols = block + (rank < rem ? 1 : 0);
    int start = rank * block + min(rank, rem);

    vector<vector<int>> dp(m + 1, vector<int>(localCols + 2, 0));
    vector<int> left_col(m + 1, 0), right_col(m + 1, 0);

    int local_max = 0;

    for (int i = 1; i <= m; i++) {
        if (rank > 0)
            MPI_Recv(left_col.data(), m + 1, MPI_INT, rank - 1, 99, MPI_COMM_WORLD, MPI_STATUS_IGNORE);

        for (int j = 1; j <= localCols; j++) {
            int global_j = start + j;
            int diag = (j == 1) ? left_col[i - 1] : dp[i - 1][j - 1];
            int up = dp[i - 1][j];
            int left = (j == 1) ? left_col[i] : dp[i][j - 1];
            int match = diag + getScore(seqA[i - 1], seqB[global_j - 1]);
            int del = up + GAP_PENALTY;
            int ins = left + GAP_PENALTY;
            dp[i][j] = max({0, match, del, ins});
            local_max = max(local_max, dp[i][j]);
        }

        if (rank < size - 1) {
            for (int k = 0; k <= m; k++) right_col[k] = dp[k][localCols];
            MPI_Send(right_col.data(), m + 1, MPI_INT, rank + 1, 99, MPI_COMM_WORLD);
        }

        MPI_Barrier(MPI_COMM_WORLD);
    }

    if (rank == 0) {
        vector<vector<int>> full(m + 1, vector<int>(n + 1, 0));

        for (int i = 0; i <= m; i++)
            for (int j = 1; j <= localCols; j++)
                full[i][j] = dp[i][j];

        for (int r = 1; r < size; r++) {
            int rblock = n / size + (r < rem ? 1 : 0);
            int offset = r * block + min(r, rem);
            vector<int> buf((m + 1) * (rblock + 2));
            MPI_Recv(buf.data(), buf.size(), MPI_INT, r, 777, MPI_COMM_WORLD, MPI_STATUS_IGNORE);

            for (int i = 0; i <= m; i++)
                for (int j = 1; j <= rblock; j++)
                    full[i][offset + j] = buf[i * (rblock + 2) + j];
        }

        ofstream f("matrix_mpi.csv");
        for (int i = 0; i <= m; i++) {
            for (int j = 0; j <= n; j++) {
                f << full[i][j];
                if (j != n) f << ",";
            }
            f << "\n";
        }
        f.close();
        cout << "Matrix saved as matrix_mpi.csv\n";
    } else {
        int total = (m + 1) * (localCols + 2);
        vector<int> flat(total);
        for (int i = 0; i <= m; i++)
            for (int j = 0; j <= localCols + 1; j++)
                flat[i * (localCols + 2) + j] = dp[i][j];
        MPI_Send(flat.data(), flat.size(), MPI_INT, 0, 777, MPI_COMM_WORLD);
    }

    struct { int val; int rank; } local_data{local_max, rank}, global_data;
    MPI_Allreduce(&local_data, &global_data, 1, MPI_2INT, MPI_MAXLOC, MPI_COMM_WORLD);

    return {global_data.val};
}

int main(int argc, char** argv) {
    MPI_Init(&argc, &argv);
    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    string seqA, seqB;
    if (rank == 0) {
        cout << "\nRunning MPI Smith–Waterman (" << size << " processes)\n";
        cout << "Enter first sequence: ";
        cin >> seqA;
        cout << "Enter second sequence: ";
        cin >> seqB;

        cout << "Processes: " << size << endl;
        cout << "Sequence1 length: " << seqA.length()
             << ", Sequence2 length: " << seqB.length() << endl;
    }

    int lenA, lenB;
    if (rank == 0) { lenA = seqA.size(); lenB = seqB.size(); }
    MPI_Bcast(&lenA, 1, MPI_INT, 0, MPI_COMM_WORLD);
    MPI_Bcast(&lenB, 1, MPI_INT, 0, MPI_COMM_WORLD);
    if (rank != 0) { seqA.resize(lenA); seqB.resize(lenB); }
    MPI_Bcast(&seqA[0], lenA, MPI_CHAR, 0, MPI_COMM_WORLD);
    MPI_Bcast(&seqB[0], lenB, MPI_CHAR, 0, MPI_COMM_WORLD);

    auto start = high_resolution_clock::now();
    AlignmentResult result = smithWatermanParallel(seqA, seqB, rank, size);
    auto end = high_resolution_clock::now();
    auto duration_us = duration_cast<microseconds>(end - start).count();
    double duration_ms = duration_us / 1000.0;

    if (rank == 0) {
        cout << "Best score: " << result.score << "\n";
        cout << "Execution time: " << duration_us << " µs (" << duration_ms << " ms)\n";

        // Update JSON summary
        Json::Value root;
        ifstream jsonIn("summary_mpi.json");
        if (jsonIn.good()) jsonIn >> root;
        jsonIn.close();

            root["Parallel_ms"] = duration_ms; // Store only elapsed time (ms). Do not store score or microseconds per user's request.
        if (root.isMember("Sequential_ms")) {
            double seq_ms = root["Sequential_ms"].asDouble();
            double speedup = (duration_ms > 0) ? seq_ms / duration_ms : 0;
            double eff = (size > 0) ? (speedup / size) * 100.0 : 0.0;
                root["Speedup"] = speedup; // Compute speedup/efficiency only if Sequential_ms exists and exec_time > 0.
                root["Efficiency_%"] = eff;
        }

        ofstream jsonOut("summary_mpi.json");
        jsonOut << root;
        jsonOut.close();

        cout << "Summary updated in summary_mpi.json\n";
    }

    MPI_Finalize();
    return 0;
}

// # Compile MPI parallel version
// mpic++ -O2 sw_parallel.cpp -ljsoncpp -o sw_parallel

// Run MPI Parallel version
// mpirun -np 4 ./sw_parallel