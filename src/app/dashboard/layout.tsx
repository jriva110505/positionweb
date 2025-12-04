"use client";

import React, { useEffect, useState } from "react";
import { getToken, logoutUser, getUsername, getBarrierToken } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { API_BASE } from "@/lib/config";

interface Position {
  position_id: number;
  position_code: string;
  position_name: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [positionCode, setPositionCode] = useState("");
  const [positionName, setPositionName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [username, setUsername] = useState<string>("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }

    setUsername(getUsername());
    fetchPositions();
  }, []);

  function authHeaders() {
    const token = getToken();
    return {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    };
  }

  async function fetchPositions() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/positions`, {
        method: "GET",
        headers: authHeaders(),
      });

      if (res.status === 401) {
        logoutUser();
        router.push("/login");
        return;
      }

      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);

      const data = await res.json();
      const mappedData = data.map((pos: any) => ({
        position_id: pos.position_id ?? pos.id,
        position_code: pos.position_code,
        position_name: pos.position_name,
      }));

      setPositions(mappedData);
    } catch (err: any) {
      setError(err.message || "Failed to fetch positions");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateOrUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      position_code: positionCode,
      position_name: positionName,
    };

    try {
      let res: Response;
      if (editingId) {
        res = await fetch(`${API_BASE}/positions/${editingId}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`${API_BASE}/positions`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
      }

      if (res.status === 401) {
        logoutUser();
        router.push("/login");
        return;
      }

      if (!res.ok) throw new Error(`Save failed: ${res.status}`);

      setPositionCode("");
      setPositionName("");
      setEditingId(null);
      fetchPositions();
    } catch (err: any) {
      setError(err.message || "Save failed");
    }
  }

  function startEdit(p: Position) {
    setEditingId(p.position_id);
    setPositionCode(p.position_code);
    setPositionName(p.position_name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this position?")) return;

    try {
      const res = await fetch(`${API_BASE}/positions/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
      fetchPositions();
    } catch (e: any) {
      setError(e?.message || "Delete failed");
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setPositionCode("");
    setPositionName("");
  }

  function handleLogout() {
    logoutUser();
    router.push("/login");
  }

  return (
    <div className="w-full min-h-screen bg-[url('/qqq.jpg')] bg-cover bg-center flex flex-col text-white pt-14">

      {/* HEADER – FULL WIDTH */}
      <header className="w-full px-16 flex items-center justify-between mb-12">
        <h1 className="text-4xl font-extrabold tracking-widest italic drop-shadow-lg">
          POSITIONS DASHBOARD ({username.toUpperCase()})
        </h1>

        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={fetchPositions}
            className="border-2 border-white text-black hover:bg-white hover:text-black px-6 py-2 text-lg"
          >
            REFRESH
          </Button>

          <Button
            variant="destructive"
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 px-6 py-2 text-lg"
          >
            LOG OUT
          </Button>
        </div>
      </header>

      {/* 2-COLUMN LAYOUT – NOW ALIGNED LEFT & RIGHT */}
      <div className="w-full px-16 flex flex-col lg:flex-row justify-between gap-12">

        {/* LEFT CARD */}
        <div className="bg-white rounded-3xl shadow-2xl p-10 text-black w-full lg:w-[47%]">
          <h2 className="text-3xl font-bold text-center mb-6 tracking-widest">
            {editingId ? "EDIT POSITION" : "CREATE POSITION"}
          </h2>

          <form onSubmit={handleCreateOrUpdate} className="space-y-6">
            <div>
              <label className="block mb-2 font-semibold tracking-widest">POSITION CODE</label>
              <Input
                placeholder="Position Code..."
                value={positionCode}
                onChange={(e) => setPositionCode(e.target.value)}
                required
                className="border-2 border-black rounded-full px-5 py-3"
              />
            </div>

            <div>
              <label className="block mb-2 font-semibold tracking-widest">POSITION NAME</label>
              <Input
                placeholder="Position Name..."
                value={positionName}
                onChange={(e) => setPositionName(e.target.value)}
                required
                className="border-2 border-black rounded-full px-5 py-3"
              />
            </div>

            <div className="flex flex-col gap-4">
              <Button
                type="submit"
                className="w-full bg-black text-white py-3 rounded-xl hover:bg-gray-800 text-lg tracking-widest"
              >
                {editingId ? "UPDATE" : "CREATE"}
              </Button>

              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                  className="w-full border-2 border-black py-3 rounded-xl hover:bg-gray-200 text-lg tracking-widest"
                >
                  CANCEL
                </Button>
              )}
            </div>

            {error && <p className="text-red-600 mt-2 text-center">{error}</p>}
          </form>
        </div>

        {/* RIGHT CARD */}
        <div className="bg-white rounded-3xl shadow-2xl p-10 text-black w-full lg:w-[47%]">
          <h2 className="text-2xl font-bold mb-4 tracking-widest">
            Positions List {loading && "(Loading...)"}
          </h2>

          <div className="overflow-y-auto max-h-[500px] border border-gray-300 rounded">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200">
                  <th className="px-4 py-3 font-bold">ID</th>
                  <th className="px-4 py-3 font-bold">Code</th>
                  <th className="px-4 py-3 font-bold">Name</th>
                  <th className="px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>

              <tbody>
                {positions.map((p) => (
                  <tr key={p.position_id} className="border-b">
                    <td className="px-4 py-3">{p.position_id}</td>
                    <td className="px-4 py-3">{p.position_code}</td>
                    <td className="px-4 py-3">{p.position_name}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-2 border-black hover:bg-black hover:text-white"
                          onClick={() => startEdit(p)}
                        >
                          Edit
                        </Button>

                        <Button
                          size="sm"
                          className="bg-red-600 text-white hover:bg-red-700"
                          onClick={() => handleDelete(p.position_id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}

                {positions.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="py-5 text-center text-gray-500">
                      No positions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
