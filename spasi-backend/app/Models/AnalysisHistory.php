<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalysisHistory extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'address',
        'business_type',
        'latitude',
        'longitude',
        'radius_meters',
        'score',
        'classification',
        'image_url',
        'quadrants_summary',
        'kpi_data',
        'raw_response',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'radius_meters' => 'integer',
        'score' => 'float',
    ];
}
