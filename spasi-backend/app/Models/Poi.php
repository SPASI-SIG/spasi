<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Poi extends Model
{
    protected $fillable = [
        'place_id',
        'osm_id',
        'name',
        'sector',
        'primary_type',
        'latitude',
        'longitude',
        'rating',
        'user_rating_count',
        'price_level',
        'formatted_address',
        'quadrant',
        'metadata',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'rating' => 'float',
        'user_rating_count' => 'integer',
    ];
}
