import pandas as pd
import json
import uuid


def df_to_label_studio(df: pd.DataFrame,
                       image_base_url: str = "http://localhost:8080/data/local-files/?d=combined_zip/") -> list:
    tasks = []

    for image_name, group in df.groupby("image_name"):
        prediction_results = []

        for _, row in group.iterrows():
            label = row["label"]
            x1, y1, x2, y2 = row["x1"], row["y1"], row["x2"], row["y2"]

            region_id = str(uuid.uuid4())[:8]

            img_width  = 1280
            img_height = 720

            x_pct = (x1 / img_width) * 100
            y_pct = (y1 / img_height) * 100
            w_pct = ((x2 - x1) / img_width) * 100
            h_pct = ((y2 - y1) / img_height) * 100

            # ── Bounding box ──
            prediction_results.append({
                "id": region_id,
                "type": "rectanglelabels",
                "from_name": "bbox_label",
                "to_name": "image",
                "original_width": img_width,
                "original_height": img_height,
                "image_rotation": 0,
                "value": {
                    "rotation": 0,
                    "x": x_pct,
                    "y": y_pct,
                    "width": w_pct,
                    "height": h_pct,
                    "rectanglelabels": [label.strip().capitalize()]
                }
            })

            # ── Per-person attributes ──
            if label.lower() == "person":

                if pd.notna(row.get("gender_label")):
                    prediction_results.append({
                        # "id": str(uuid.uuid4())[:8],
                        "id": region_id,
                        "type": "choices",
                        "from_name": "gender",
                        "to_name": "image",
                        # "parent_id": region_id,          # ← links to bbox above
                        "original_width": 1280,
                        "original_height": 720,
                        "image_rotation": 0,
                        "value": {
                            "x": x_pct,
                            "y": y_pct,
                            "width": w_pct,
                            "height": h_pct,
                            "choices": [str(row["gender_label"]).strip().capitalize()]
                        }
                    })

                if pd.notna(row.get("age_label")):
                    prediction_results.append({
                        "id": region_id,
                        "type": "choices",
                        "from_name": "age",
                        "to_name": "image",
                        # "parent_id": region_id,
                        "original_width": 1280,
                        "original_height": 720,
                        "image_rotation": 0,
                        "value": {
                            "x": x_pct,
                            "y": y_pct,
                            "width": w_pct,
                            "height": h_pct,
                            "choices": [str(row["age_label"]).strip().capitalize()]
                        }
                    })

                if pd.notna(row.get("role_label")):
                    prediction_results.append({
                        "id": region_id,
                        "type": "choices",
                        "from_name": "role",
                        "to_name": "image",
                        # "parent_id": region_id,
                        "original_width": 1280,
                        "original_height": 720,
                        "image_rotation": 0,
                        "value": {
                            "x": x_pct,
                            "y": y_pct,
                            "width": w_pct,
                            "height": h_pct,
                            "choices": [str(row["role_label"]).strip().capitalize()]
                        }
                    })

        task = {
            "data": {
                "image": f"{image_base_url}{image_name}"
            },
            # ── KEY CHANGE: use 'predictions' not 'annotations' ──
            # predictions = pre-filled suggestions (shown but not submitted)
            # annotator sees them, can accept as-is or modify, then hits Submit
            "predictions": [
                {
                    "model_version": "pseudo_labels_v1",
                    "score": 1.0,
                    "result": prediction_results
                }
            ]
        }
        tasks.append(task)

    return tasks


def export_to_json(df: pd.DataFrame,
                   output_path: str = "label_studio_tasks.json",
                   image_base_url: str = "http://localhost:8080/data/local-files/?d=combined_zip/"):

    tasks = df_to_label_studio(df, image_base_url)

    with open(output_path, "w") as f:
        json.dump(tasks, f, indent=2)

    print(f"✅ Exported {len(tasks)} tasks to '{output_path}'")
    print(f"   Predictions pre-filled: {sum(len(t['predictions'][0]['result']) for t in tasks)}")
    return tasks


# ── USAGE ──
if __name__ == "__main__":
    # If you don't have img_width/img_height, add them:
    # from PIL import Image
    # import os
    # def add_dims(df, folder):
    #     dims = {}
    #     for n in df["image_name"].unique():
    #         with Image.open(os.path.join(folder, n)) as im:
    #             dims[n] = im.size
    #     df["img_width"]  = df["image_name"].map(lambda x: dims[x][0])
    #     df["img_height"] = df["image_name"].map(lambda x: dims[x][1])
    #     return df
    # final_df_01 = add_dims(final_df_01, "/path/to/images")
    import pandas as pd
    df_5 = pd.read_parquet("df_5.parquet")
    export_to_json(
        df_5,
        output_path="df_5_task.json",
        image_base_url="http://localhost:8080/data/local-files/?d=combined_zip/"
    )