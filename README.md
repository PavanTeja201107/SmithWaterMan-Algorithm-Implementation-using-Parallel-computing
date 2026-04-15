# Smith-Waterman Algorithm

A small project that demonstrates the Smith-Waterman local sequence alignment algorithm with:
- A simple web UI (`index.html`, `script.js`, `styles.css`)
- C++ sequential and MPI-based implementations in `MPI/`

## Run (Web)
Open `index.html` in a browser.

## Run (C++)
From the `MPI/` folder:

```bash
g++ sw_seq_mpi.cpp -o sw_seq_mpi
./sw_seq_mpi

g++ sw_parallel.cpp -o sw_parallel
./sw_parallel
```

Output files in `MPI/` include:
- `matrix_mpi.csv`
- `matrix_seq_mpi.csv`
- `summary_mpi.json`
